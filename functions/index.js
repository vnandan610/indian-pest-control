import { onCall, HttpsError } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { logger } from "firebase-functions";
import { createHash, randomUUID } from "node:crypto";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { calculateQuote, money } from "./quote.js";

initializeApp();

const db = getFirestore();
const resendApiKey = defineSecret("RESEND_API_KEY");
const DEFAULT_EMAIL_FROM = "Indian Pest Control <care@indianpestcontrol.in>";
const enforceAppCheck = process.env.FUNCTIONS_EMULATOR !== "true";

const mobilePattern = /^[6-9]\d{9}$/;

function cleanText(value, maxLength) {
  if (typeof value !== "string") return "";
  return value
    .trim()
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .slice(0, maxLength);
}

function cleanMultilineText(value, maxLength) {
  if (typeof value !== "string") return "";
  return value
    .trim()
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "")
    .slice(0, maxLength);
}

function normalizePhone(value) {
  if (typeof value !== "string") return "";
  const digits = value.replace(/[^\d]/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits.slice(0, 10);
}

function isValidIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[char]);
}

function pdfSafeText(value) {
  return String(value ?? "")
    .replace(/\u20B9/g, "INR ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, " ");
}

function wrapText(text, maxChars) {
  const paragraphs = pdfSafeText(text).split(/\n/);
  const lines = [];
  for (const paragraph of paragraphs) {
    const trimmed = paragraph.trim();
    if (!trimmed) {
      lines.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = "";
    for (const word of words) {
      if (word.length > maxChars) {
        if (current) {
          lines.push(current);
          current = "";
        }
        for (let i = 0; i < word.length; i += maxChars) {
          lines.push(word.slice(i, i + maxChars));
        }
      } else if (!current) {
        current = word;
      } else if (current.length + 1 + word.length <= maxChars) {
        current += " " + word;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export const updateEnquiry = onCall(
  { region: "asia-south1", enforceAppCheck },
  async (request) => {
    if (!request.auth || request.auth.token.admin !== true) {
      throw new HttpsError(
        "permission-denied",
        "Administrator access is required.",
      );
    }

    const { enquiryId, status, assignedTo, followUpAt } = request.data ?? {};
    const id = cleanText(enquiryId, 100);
    const allowedStatuses = new Set([
      "New",
      "Contacted",
      "Scheduled",
      "Completed",
      "Cancelled",
    ]);

    if (!id)
      throw new HttpsError("invalid-argument", "An enquiry is required.");
    if (status !== undefined && !allowedStatuses.has(status)) {
      throw new HttpsError("invalid-argument", "Invalid enquiry status.");
    }

    const doc = db.collection("enquiries").doc(id);
    const snapshot = await doc.get();
    if (!snapshot.exists)
      throw new HttpsError("not-found", "Enquiry was not found.");

    const previous = snapshot.data();
    const update = {
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: request.auth.uid,
    };
    if (status !== undefined) update.status = cleanText(status, 30);
    if (assignedTo !== undefined)
      update.assignedTo = assignedTo ? cleanText(assignedTo, 100) : null;
    if (followUpAt !== undefined)
      update.followUpAt = followUpAt ? cleanText(followUpAt, 30) : null;

    await doc.set(update, { merge: true });
    await db.collection("audit").add({
      action: "enquiry_updated",
      enquiryId: id,
      previousStatus: previous.status || null,
      status: update.status ?? previous.status ?? null,
      assignedTo: update.assignedTo ?? previous.assignedTo ?? null,
      followUpAt: update.followUpAt ?? previous.followUpAt ?? null,
      actorUid: request.auth.uid,
      createdAt: FieldValue.serverTimestamp(),
    });

    logger.info("Enquiry updated", {
      enquiryId: id,
      actorUid: request.auth.uid,
      status: update.status,
    });
    return { success: true };
  },
);

export const createQuote = onCall(
  { region: "asia-south1", enforceAppCheck },
  async (request) => {
    if (!request.auth || request.auth.token.admin !== true) {
      throw new HttpsError(
        "permission-denied",
        "Administrator access is required.",
      );
    }

    const data = request.data ?? {};
    const enquiryId = cleanText(data.enquiryId, 100);
    const customerName = cleanText(data.customerName, 100);
    const customerEmail = cleanText(data.customerEmail, 150).toLowerCase();
    const customerPhone = cleanText(data.customerPhone, 20);
    const customerAddress = cleanMultilineText(data.customerAddress, 500);
    const validity = cleanText(data.validity, 20);
    const terms = cleanMultilineText(data.terms, 3000);
    const notes = cleanMultilineText(data.notes, 3000);
    const taxPercent = Math.min(100, Math.max(0, money(data.taxPercent)));
    const discountPercent = Math.min(
      100,
      Math.max(0, money(data.discountPercent)),
    );

    if (customerEmail && !/^\S+@\S+\.\S+$/.test(customerEmail)) {
      throw new HttpsError(
        "invalid-argument",
        "Enter a valid customer email address.",
      );
    }

    if (
      !customerName ||
      !Array.isArray(data.items) ||
      data.items.length === 0
    ) {
      throw new HttpsError(
        "invalid-argument",
        "Customer and at least one line item are required.",
      );
    }

    const items = data.items.map((item) => ({
      description: cleanText(item.description, 240),
      quantity: money(item.quantity),
      price: money(item.price),
    }));
    if (
      items.some(
        (item) => !item.description || item.quantity <= 0 || item.price < 0,
      )
    ) {
      throw new HttpsError(
        "invalid-argument",
        "Every line item needs a description, quantity and valid price.",
      );
    }

    const totals = calculateQuote(items, taxPercent, discountPercent);
    const quoteId = randomUUID();
    const reference = `IPC-Q-${Date.now().toString().slice(-8)}-${randomUUID().slice(0, 4).toUpperCase()}`;

    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const pageWidth = 595.28;
    const pageHeight = 841.89;
    let page = pdf.addPage([pageWidth, pageHeight]);
    let y = 790;

    const ensureSpace = (needed = 24) => {
      if (y - needed < 60) {
        page = pdf.addPage([pageWidth, pageHeight]);
        y = 790;
      }
    };

    const drawLine = (text, options = {}) => {
      const {
        x = 50,
        size = 10,
        useBold = false,
        lineHeight = size + 5,
        color,
      } = options;
      ensureSpace(lineHeight);
      page.drawText(pdfSafeText(text), {
        x,
        y,
        size,
        font: useBold ? bold : font,
        ...(color ? { color } : {}),
      });
      y -= lineHeight;
    };

    drawLine("INDIAN PEST CONTROL", {
      size: 18,
      useBold: true,
      lineHeight: 24,
      color: rgb(0.055, 0.42, 0.27),
    });
    drawLine(`Quotation: ${reference}`, {
      size: 12,
      useBold: true,
      lineHeight: 22,
    });
    drawLine(`Customer: ${customerName}`, { size: 10, lineHeight: 16 });

    if (customerAddress) {
      const addressLines = wrapText(`Address: ${customerAddress}`, 82);
      for (const line of addressLines) {
        drawLine(line, { size: 10, lineHeight: 15 });
      }
    }
    if (customerPhone) {
      drawLine(`Phone: ${customerPhone}`, { size: 10, lineHeight: 15 });
    }
    if (customerEmail) {
      drawLine(`Email: ${customerEmail}`, { size: 10, lineHeight: 18 });
    } else {
      y -= 6;
    }

    ensureSpace(24);
    page.drawLine({
      start: { x: 50, y: y + 4 },
      end: { x: 545, y: y + 4 },
      thickness: 0.75,
      color: rgb(0.82, 0.86, 0.84),
    });
    y -= 10;

    totals.items.forEach((item, index) => {
      const descLines = wrapText(`${index + 1}. ${item.description}`, 46);
      ensureSpace(Math.max(18, descLines.length * 14 + 6));
      const startY = y;
      for (const line of descLines) {
        page.drawText(line, { x: 50, y, size: 10, font });
        y -= 14;
      }
      page.drawText(
        pdfSafeText(
          `${item.quantity} x INR ${item.price.toFixed(2)} = INR ${item.amount.toFixed(2)}`,
        ),
        { x: 330, y: startY, size: 9, font },
      );
      y -= 6;
    });

    y -= 10;
    ensureSpace(80);
    page.drawLine({
      start: { x: 330, y: y + 10 },
      end: { x: 545, y: y + 10 },
      thickness: 0.75,
      color: rgb(0.82, 0.86, 0.84),
    });
    drawLine(`Subtotal: INR ${totals.subtotal.toFixed(2)}`, {
      x: 330,
      size: 10,
      lineHeight: 16,
    });
    drawLine(
      `Discount (${discountPercent.toFixed(2)}%): -INR ${totals.discount.toFixed(2)}`,
      { x: 330, size: 10, lineHeight: 16 },
    );
    drawLine(
      `Tax (${taxPercent.toFixed(2)}%): INR ${totals.tax.toFixed(2)}`,
      { x: 330, size: 10, lineHeight: 18 },
    );
    drawLine(`Total: INR ${totals.total.toFixed(2)}`, {
      x: 330,
      size: 12,
      useBold: true,
      lineHeight: 26,
    });

    if (validity) {
      drawLine(`Valid until: ${validity}`, { size: 9, lineHeight: 18 });
    }
    if (terms) {
      drawLine("Terms & Conditions:", {
        size: 10,
        useBold: true,
        lineHeight: 14,
      });
      for (const line of wrapText(terms, 92)) {
        drawLine(line || " ", { size: 8.5, lineHeight: 12 });
      }
      y -= 6;
    }
    if (notes) {
      drawLine("Notes:", { size: 10, useBold: true, lineHeight: 14 });
      for (const line of wrapText(notes, 92)) {
        drawLine(line || " ", { size: 8.5, lineHeight: 12 });
      }
    }

    const pdfBytes = await pdf.save();
    const pdfPath = `quotes/${quoteId}/${reference}.pdf`;
    await getStorage()
      .bucket()
      .file(pdfPath)
      .save(Buffer.from(pdfBytes), {
        resumable: false,
        metadata: {
          contentType: "application/pdf",
          metadata: { quoteId, reference },
        },
      });

    const quote = {
      reference,
      enquiryId: enquiryId || null,
      customerName,
      customerEmail,
      customerPhone,
      customerAddress,
      items: totals.items,
      taxPercent,
      discountPercent,
      subtotal: totals.subtotal,
      discount: totals.discount,
      taxable: totals.taxable,
      tax: totals.tax,
      total: totals.total,
      validity: validity || null,
      terms,
      notes,
      status: "Draft",
      pdfPath,
      sentAt: null,
      createdBy: request.auth.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    await db.collection("quotes").doc(quoteId).create(quote);
    await db.collection("audit").add({
      action: "quote_created",
      quoteId,
      reference,
      actorUid: request.auth.uid,
      total: totals.total,
      createdAt: FieldValue.serverTimestamp(),
    });

    return { quoteId, reference, total: totals.total, pdfPath };
  },
);

export const sendQuote = onCall(
  {
    region: "asia-south1",
    enforceAppCheck,
    secrets: [resendApiKey],
  },
  async (request) => {
    if (!request.auth || request.auth.token.admin !== true) {
      throw new HttpsError(
        "permission-denied",
        "Administrator access is required.",
      );
    }

    const quoteId = cleanText(request.data?.quoteId, 100);
    if (!quoteId)
      throw new HttpsError("invalid-argument", "A quote is required.");

    const quoteRef = db.collection("quotes").doc(quoteId);
    const snapshot = await quoteRef.get();
    if (!snapshot.exists)
      throw new HttpsError("not-found", "Quote was not found.");

    const quote = snapshot.data();
    if (!quote.customerEmail)
      throw new HttpsError(
        "failed-precondition",
        "The customer email is missing.",
      );

    const apiKey = resendApiKey.value();
    if (!apiKey)
      throw new HttpsError(
        "failed-precondition",
        "Email delivery is not configured.",
      );

    const file = await getStorage().bucket().file(quote.pdfPath).download();
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || DEFAULT_EMAIL_FROM,
        to: [quote.customerEmail],
        subject: `Pest control quote ${quote.reference}`,
        html: `<p>Dear ${escapeHtml(quote.customerName)},</p><p>Please find your pest control quote attached.</p><p><strong>Quote:</strong> ${escapeHtml(quote.reference)}<br><strong>Total:</strong> INR ${Number(quote.total).toFixed(2)}</p><p>Indian Pest Control</p>`,
        attachments: [
          {
            filename: `${quote.reference}.pdf`,
            content: file[0].toString("base64"),
          },
        ],
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      logger.error("Quote email failed", { quoteId, detail });
      throw new HttpsError(
        "internal",
        "The email provider rejected the quote.",
      );
    }

    await quoteRef.set(
      {
        status: "Sent",
        sentAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
    await db.collection("audit").add({
      action: "quote_sent",
      quoteId,
      reference: quote.reference,
      actorUid: request.auth.uid,
      createdAt: FieldValue.serverTimestamp(),
    });
    return { success: true };
  },
);

export const submitEnquiry = onCall(
  {
    region: "asia-south1",
    enforceAppCheck,
    consumeAppCheckToken: enforceAppCheck,
  },
  async (request) => {
    const data = request.data ?? {};
    const errors = {};

    const rawRequestType = cleanText(data.requestType, 20).toLowerCase();
    const requestType =
      rawRequestType === "quote" ? "quote" : "inspection";
    const name = cleanText(data.name, 100);
    const phone = normalizePhone(
      typeof data.phone === "string" ? data.phone : "",
    );
    const email = cleanText(data.email, 150).toLowerCase();
    const city = cleanText(data.city, 50);
    const propertyType = cleanText(data.propertyType, 50);
    const service = cleanText(data.service, 100);
    const address = cleanText(data.address, 500);
    const preferredDate = cleanText(data.preferredDate, 10);
    const preferredTime = cleanText(data.preferredTime, 50);
    const notes = cleanMultilineText(data.notes, 2000);
    const rawArea =
      data.areaSqFt !== undefined && data.areaSqFt !== null
        ? String(data.areaSqFt).trim()
        : "";
    let areaSqFt = null;
    if (rawArea) {
      const parsedArea = Number(rawArea);
      if (
        !Number.isFinite(parsedArea) ||
        parsedArea <= 0 ||
        parsedArea > 1_000_000
      ) {
        errors.areaSqFt = "Enter a valid area in sq ft (1 to 1,000,000).";
      } else {
        areaSqFt = Math.round(parsedArea);
      }
    }

    const rawPhoto =
      typeof data.photoBase64 === "string" ? data.photoBase64.trim() : "";
    if (rawPhoto.length > 4_200_000) {
      errors.photo = "The photo must be under 3 MB.";
    }
    const photoBase64 = rawPhoto;

    if (name.length < 2) errors.name = "Enter a valid name.";
    if (!mobilePattern.test(phone))
      errors.phone = "Enter a valid 10-digit mobile number.";
    if (email && !/^\S+@\S+\.\S+$/.test(email))
      errors.email = "Enter a valid email address.";
    if (!city) errors.city = "Select a city.";
    if (!propertyType) errors.propertyType = "Select a property type.";
    if (!service) errors.service = "Select a service.";
    if (address.length < 8) errors.address = "Enter the service address.";
    if (!isValidIsoDate(preferredDate))
      errors.preferredDate = "Select a preferred date.";
    if (!preferredTime) errors.preferredTime = "Select a preferred time.";
    if (cleanText(data.website, 100)) errors.website = "Submission rejected.";

    if (Object.keys(errors).length) {
      throw new HttpsError(
        "invalid-argument",
        "Please correct the highlighted fields.",
        { errors },
      );
    }

    const rawIp =
      request.rawRequest?.headers?.["x-forwarded-for"]
        ?.toString()
        .split(",")[0] ||
      request.rawRequest?.headers?.["x-real-ip"]?.toString() ||
      "unknown";
    const ipHash = createHash("sha256")
      .update(rawIp)
      .digest("hex")
      .slice(0, 32);
    const limitRef = db.collection("spam_limits").doc(ipHash);

    await db.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(limitRef);
      const now = Date.now();
      const existing = snapshot.exists ? snapshot.data() : {};
      const windowStarted =
        typeof existing.windowStarted === "number"
          ? existing.windowStarted
          : now;
      const withinWindow = now - windowStarted < 60 * 60 * 1000;
      const count = withinWindow ? (existing.count || 0) + 1 : 1;

      if (count > 8) {
        throw new HttpsError(
          "resource-exhausted",
          "Too many enquiries. Please try again later.",
        );
      }

      transaction.set(
        limitRef,
        {
          windowStarted: withinWindow ? windowStarted : now,
          count,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
    });

    const enquiryId = randomUUID();
    const reference = `IPC-${Date.now().toString().slice(-8)}`;
    let photoPath = null;

    if (photoBase64) {
      const matches = photoBase64.match(
        /^data:image\/([a-zA-Z0-9]+);base64,(.+)$/,
      );
      if (!matches)
        throw new HttpsError(
          "invalid-argument",
          "The photo format is invalid.",
        );

      const extRaw = matches[1].toLowerCase();
      const mimeType = `image/${extRaw === "jpg" ? "jpeg" : extRaw}`;
      const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);
      if (!allowed.has(mimeType))
        throw new HttpsError(
          "invalid-argument",
          "Only JPEG, PNG or WebP photos are accepted.",
        );

      const buffer = Buffer.from(matches[2], "base64");
      if (buffer.length > 3_000_000)
        throw new HttpsError(
          "invalid-argument",
          "The photo must be under 3 MB.",
        );

      photoPath = `enquiry-photos/${enquiryId}/attachment.${extRaw === "jpeg" ? "jpg" : extRaw}`;
      await getStorage()
        .bucket()
        .file(photoPath)
        .save(buffer, {
          resumable: false,
          metadata: {
            contentType: mimeType,
            metadata: { enquiryId, uploadedBy: "public-enquiry" },
          },
        });
    }

    await db.collection("enquiries").doc(enquiryId).create({
      reference,
      requestType,
      name,
      phone,
      email,
      city,
      propertyType,
      areaSqFt,
      service,
      address,
      preferredDate,
      preferredTime,
      notes,
      photoPath,
      status: "New",
      assignedTo: null,
      followUpAt: null,
      source: "website",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    await db.collection("audit").add({
      action: "enquiry_created",
      enquiryId,
      reference,
      requestType,
      ipHash,
      createdAt: FieldValue.serverTimestamp(),
    });

    logger.info("Enquiry received", {
      enquiryId,
      reference,
      requestType,
      city,
      service,
    });

    return { enquiryId, reference };
  },
);
