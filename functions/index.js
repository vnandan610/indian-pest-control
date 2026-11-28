import { onCall, HttpsError } from "firebase-functions/v2/https";
import { defineSecret, defineString } from "firebase-functions/params";
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { logger } from "firebase-functions";
import { createHash, randomUUID } from "node:crypto";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { calculateQuote, money } from "./quote.js";

initializeApp({ credential: applicationDefault() });

const db = getFirestore();
const resendApiKey = defineSecret("RESEND_API_KEY");
const emailFrom = defineString("EMAIL_FROM", {
  default: "Indian Pest Control <care@indianpestcontrol.in>",
});

const mobilePattern = /^[6-9]\d{9}$/;

function cleanText(value, maxLength) {
  if (typeof value !== "string") return "";
  return value
    .trim()
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .slice(0, maxLength);
}

export const updateEnquiry = onCall(
  { region: "asia-south1", enforceAppCheck: true },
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
  { region: "asia-south1", enforceAppCheck: true },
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
    const customerAddress = cleanText(data.customerAddress, 500);
    const validity = cleanText(data.validity, 20);
    const terms = cleanText(data.terms, 3000);
    const notes = cleanText(data.notes, 3000);
    const taxPercent = money(data.taxPercent);
    const discountPercent = money(data.discountPercent);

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
    const page = pdf.addPage([595.28, 841.89]);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    let y = 790;

    page.drawText("INDIAN PEST CONTROL", { x: 50, y, size: 18, font: bold });
    y -= 26;
    page.drawText(`Quote ${reference}`, { x: 50, y, size: 12, font: bold });
    y -= 24;
    page.drawText(`Customer: ${customerName}`, { x: 50, y, size: 10, font });
    y -= 16;
    if (customerAddress) {
      page.drawText(`Address: ${customerAddress}`, {
        x: 50,
        y,
        size: 10,
        font,
      });
      y -= 16;
    }
    if (customerPhone) {
      page.drawText(`Phone: ${customerPhone}`, { x: 50, y, size: 10, font });
      y -= 16;
    }
    if (customerEmail) {
      page.drawText(`Email: ${customerEmail}`, { x: 50, y, size: 10, font });
      y -= 20;
    }

    totals.items.forEach((item, index) => {
      if (y < 100) return;
      page.drawText(`${index + 1}. ${item.description}`, {
        x: 50,
        y,
        size: 10,
        font,
      });
      page.drawText(
        `${item.quantity} x INR ${item.price.toFixed(2)} = INR ${item.amount.toFixed(2)}`,
        { x: 330, y, size: 9, font },
      );
      y -= 18;
    });

    y -= 12;
    page.drawText(`Subtotal: INR ${totals.subtotal.toFixed(2)}`, {
      x: 330,
      y,
      size: 10,
      font,
    });
    y -= 16;
    page.drawText(
      `Discount: INR ${totals.discount.toFixed(2)} (${discountPercent.toFixed(2)}%)`,
      { x: 330, y, size: 10, font },
    );
    y -= 16;
    page.drawText(
      `Tax: INR ${totals.tax.toFixed(2)} (${taxPercent.toFixed(2)}%)`,
      { x: 330, y, size: 10, font },
    );
    y -= 16;
    page.drawText(`Total: INR ${totals.total.toFixed(2)}`, {
      x: 330,
      y,
      size: 12,
      font: bold,
    });
    y -= 30;

    if (validity) {
      page.drawText(`Valid until: ${validity}`, { x: 50, y, size: 9, font });
      y -= 16;
    }
    if (terms) {
      page.drawText("Terms:", { x: 50, y, size: 10, font: bold });
      y -= 14;
      for (const line of terms.match(/.{1,95}(?:\s|$)/g) || []) {
        page.drawText(line.trim(), { x: 50, y, size: 8, font });
        y -= 12;
      }
    }
    if (notes) {
      y -= 8;
      page.drawText("Notes:", { x: 50, y, size: 10, font: bold });
      y -= 14;
      for (const line of notes.match(/.{1,95}(?:\s|$)/g) || []) {
        page.drawText(line.trim(), { x: 50, y, size: 8, font });
        y -= 12;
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
    enforceAppCheck: true,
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
        from: emailFrom.value(),
        to: [quote.customerEmail],
        subject: `Pest control quote ${quote.reference}`,
        html: `<p>Dear ${quote.customerName},</p><p>Please find your pest control quote attached.</p><p><strong>Quote:</strong> ${quote.reference}<br><strong>Total:</strong> INR ${Number(quote.total).toFixed(2)}</p><p>Indian Pest Control</p>`,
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
  { region: "asia-south1", enforceAppCheck: true, consumeAppCheckToken: true },
  async (request) => {
    const data = request.data ?? {};
    const errors = {};

    const name = cleanText(data.name, 100);
    const phone = cleanText(data.phone, 10);
    const email = cleanText(data.email, 150).toLowerCase();
    const city = cleanText(data.city, 50);
    const propertyType = cleanText(data.propertyType, 50);
    const service = cleanText(data.service, 100);
    const address = cleanText(data.address, 500);
    const preferredDate = cleanText(data.preferredDate, 10);
    const preferredTime = cleanText(data.preferredTime, 50);
    const notes = cleanText(data.notes, 2000);
    const photoBase64 = cleanText(data.photoBase64, 3000000);

    if (name.length < 2) errors.name = "Enter a valid name.";
    if (!mobilePattern.test(phone))
      errors.phone = "Enter a valid 10-digit mobile number.";
    if (email && !/^\S+@\S+\.\S+$/.test(email))
      errors.email = "Enter a valid email address.";
    if (!city) errors.city = "Select a city.";
    if (!propertyType) errors.propertyType = "Select a property type.";
    if (!service) errors.service = "Select a service.";
    if (address.length < 8) errors.address = "Enter the service address.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate))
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

      const mimeType = `image/${matches[1] === "jpg" ? "jpeg" : matches[1]}`;
      const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);
      if (!allowed.has(mimeType))
        throw new HttpsError(
          "invalid-argument",
          "Only JPEG, PNG or WebP photos are accepted.",
        );

      const buffer = Buffer.from(matches[2], "base64");
      if (buffer.length > 3000000)
        throw new HttpsError(
          "invalid-argument",
          "The photo must be under 3 MB.",
        );

      photoPath = `enquiry-photos/${enquiryId}/attachment.${matches[1] === "jpg" ? "jpg" : matches[1]}`;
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
      name,
      phone,
      email,
      city,
      propertyType,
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
      ipHash,
      createdAt: FieldValue.serverTimestamp(),
    });

    logger.info("Enquiry received", { enquiryId, reference, city, service });

    return { enquiryId, reference };
  },
);
