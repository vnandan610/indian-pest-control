import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export function pdfSafeText(value) {
  return String(value ?? "")
    .replace(/\u20B9/g, "INR ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, " ")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, " ");
}

export function formatInr(amount) {
  const num = Number(amount);
  const safe = Number.isFinite(num) ? Math.abs(num) : 0;
  const fixed = safe.toFixed(2);
  const [intPart, decPart] = fixed.split(".");
  const formattedInt =
    intPart.length <= 3
      ? intPart
      : `${intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${intPart.slice(-3)}`;
  const sign = num < 0 ? "-" : "";
  return `${sign}${formattedInt}.${decPart}`;
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function twoDigitsToWords(n) {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o ? `${TENS[t]} ${ONES[o]}` : TENS[t];
}

function intToIndianWords(num) {
  let n = Math.floor(Math.max(0, num));
  if (n === 0) return "Zero";
  if (n >= 1000000000) return String(n);

  const parts = [];
  const crore = Math.floor(n / 10000000);
  n %= 10000000;
  if (crore) parts.push(`${twoDigitsToWords(crore)} Crore`);

  const lakh = Math.floor(n / 100000);
  n %= 100000;
  if (lakh) parts.push(`${twoDigitsToWords(lakh)} Lakh`);

  const thousand = Math.floor(n / 1000);
  n %= 1000;
  if (thousand) parts.push(`${twoDigitsToWords(thousand)} Thousand`);

  const hundred = Math.floor(n / 100);
  n %= 100;
  if (hundred) parts.push(`${ONES[hundred]} Hundred`);

  if (n) parts.push(twoDigitsToWords(n));
  return parts.join(" ");
}

export function amountInWords(amount) {
  const num = Number(amount);
  const safe = Number.isFinite(num) && num > 0 ? num : 0;
  const rupees = Math.floor(safe);
  const paise = Math.round((safe - rupees) * 100);
  const rupeeWords = intToIndianWords(rupees);
  if (paise > 0) {
    return `Indian Rupees ${rupeeWords} and ${twoDigitsToWords(paise)} Paise Only`;
  }
  return `Indian Rupees ${rupeeWords} Only`;
}

export function wrapByWidth(text, font, size, maxWidth) {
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
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        current = candidate;
      } else if (!current) {
        // Hard-split oversized single token
        let slice = "";
        for (const ch of word) {
          if (font.widthOfTextAtSize(slice + ch, size) > maxWidth && slice) {
            lines.push(slice);
            slice = ch;
          } else {
            slice += ch;
          }
        }
        current = slice;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return "-";
  const d = /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
    ? new Date(`${dateStr}T00:00:00Z`)
    : new Date(dateStr);
  if (Number.isNaN(d.getTime())) return pdfSafeText(dateStr);
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const day = String(d.getUTCDate()).padStart(2, "0");
  const mon = months[d.getUTCMonth()];
  const yr = d.getUTCFullYear();
  return `${day} ${mon} ${yr}`;
}

export async function generateQuotePdfBuffer({
  reference,
  issueDateIso,
  validity,
  customerName,
  customerPhone,
  customerEmail,
  customerAddress,
  items,
  subtotal,
  discountPercent,
  discount,
  taxPercent,
  tax,
  total,
  terms,
  notes,
  company = {},
}) {
  const brandName = pdfSafeText(
    company.brandName || "INDIAN PEST CONTROL",
  ).toUpperCase();
  const brandTagline = pdfSafeText(
    company.tagline || "Integrated Pest Management · Delhi NCR (Est. 2002)",
  );
  const companyPhone = pdfSafeText(company.phone || "+91 98100 12345");
  const companyEmail = pdfSafeText(
    company.email || "care@indianpestcontrol.in",
  );
  const companyAddress = pdfSafeText(
    company.address || "New Delhi, Delhi NCR",
  );
  const serviceAreas = pdfSafeText(
    company.serviceAreas ||
      "Delhi · Gurugram · Noida · Greater Noida · Ghaziabad · Faridabad",
  );

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const W = 595.28;
  const H = 841.89;
  const M = 40;
  const CW = W - M * 2; // 515.28

  const C_GREEN = rgb(0.055, 0.42, 0.27);
  const C_GREEN_DARK = rgb(0.039, 0.29, 0.192);
  const C_BLUE = rgb(0.043, 0.31, 0.525);
  const C_MINT = rgb(0.918, 0.957, 0.937);
  const C_SLATE_BG = rgb(0.969, 0.976, 0.984);
  const C_BORDER = rgb(0.84, 0.875, 0.86);
  const C_INK = rgb(0.063, 0.125, 0.169);
  const C_MUTED = rgb(0.38, 0.45, 0.52);
  const C_WHITE = rgb(1, 1, 1);

  let page = pdf.addPage([W, H]);
  let y = H;

  const drawRight = (text, rightX, posY, size, f, color = C_INK) => {
    const safe = pdfSafeText(text);
    const w = f.widthOfTextAtSize(safe, size);
    page.drawText(safe, { x: rightX - w, y: posY, size, font: f, color });
  };

  const drawTopHeader = (isContinuation = false) => {
    // Top green accent bar
    page.drawRectangle({ x: 0, y: H - 10, width: W, height: 10, color: C_GREEN });

    if (!isContinuation) {
      // Brand block
      page.drawRectangle({
        x: M,
        y: H - 86,
        width: CW,
        height: 66,
        color: C_SLATE_BG,
        borderColor: C_BORDER,
        borderWidth: 0.75,
      });

      page.drawText(brandName, {
        x: M + 14,
        y: H - 44,
        size: 16,
        font: bold,
        color: C_GREEN_DARK,
      });
      page.drawText(brandTagline, {
        x: M + 14,
        y: H - 59,
        size: 8.5,
        font,
        color: C_MUTED,
      });
      page.drawText(companyAddress, {
        x: M + 14,
        y: H - 72,
        size: 8.5,
        font,
        color: C_MUTED,
      });

      drawRight("QUOTATION", W - M - 14, H - 42, 16, bold, C_BLUE);
      drawRight(`Phone: ${companyPhone}`, W - M - 14, H - 58, 8.5, font, C_INK);
      drawRight(`Email: ${companyEmail}`, W - M - 14, H - 71, 8.5, font, C_INK);

      y = H - 104;
    } else {
      page.drawText(`${brandName} - Quotation ${pdfSafeText(reference)} (cont.)`, {
        x: M,
        y: H - 36,
        size: 9.5,
        font: bold,
        color: C_MUTED,
      });
      y = H - 54;
    }
  };

  const drawTableHeader = () => {
    const rowH = 24;
    page.drawRectangle({
      x: M,
      y: y - rowH,
      width: CW,
      height: rowH,
      color: C_GREEN_DARK,
    });
    const textY = y - 16;
    page.drawText("#", { x: M + 10, y: textY, size: 8.5, font: bold, color: C_WHITE });
    page.drawText("SERVICE / DESCRIPTION", {
      x: M + 36,
      y: textY,
      size: 8.5,
      font: bold,
      color: C_WHITE,
    });
    drawRight("QTY", M + 318, textY, 8.5, bold, C_WHITE);
    drawRight("RATE (INR)", M + 412, textY, 8.5, bold, C_WHITE);
    drawRight("AMOUNT (INR)", M + CW - 10, textY, 8.5, bold, C_WHITE);
    y -= rowH;
  };

  const newPage = (withTableHeader = false) => {
    page = pdf.addPage([W, H]);
    drawTopHeader(true);
    if (withTableHeader) drawTableHeader();
  };

  const ensureSpace = (needed, withTableHeader = false) => {
    if (y - needed < 72) {
      newPage(withTableHeader);
    }
  };

  // Page 1 header
  drawTopHeader(false);

  // Customer & Quote Metadata cards (side-by-side)
  const leftW = 290;
  const rightW = CW - leftW - 12;
  const rightX = M + leftW + 12;

  const addrLines = customerAddress
    ? wrapByWidth(customerAddress, font, 8.5, leftW - 24).slice(0, 4)
    : [];
  const leftLinesCount =
    2 + (customerPhone ? 1 : 0) + (customerEmail ? 1 : 0) + addrLines.length;
  const boxH = Math.max(88, 28 + leftLinesCount * 13);

  // Left card: Quotation To
  page.drawRectangle({
    x: M,
    y: y - boxH,
    width: leftW,
    height: boxH,
    color: C_WHITE,
    borderColor: C_BORDER,
    borderWidth: 0.75,
  });
  page.drawText("QUOTATION TO", {
    x: M + 12,
    y: y - 16,
    size: 7.5,
    font: bold,
    color: C_GREEN,
  });
  let ly = y - 31;
  for (const line of wrapByWidth(customerName, bold, 10.5, leftW - 24).slice(0, 2)) {
    page.drawText(line, { x: M + 12, y: ly, size: 10.5, font: bold, color: C_INK });
    ly -= 14;
  }
  if (customerPhone) {
    page.drawText(`Phone: ${pdfSafeText(customerPhone)}`, {
      x: M + 12,
      y: ly,
      size: 8.5,
      font,
      color: C_INK,
    });
    ly -= 12.5;
  }
  if (customerEmail) {
    page.drawText(`Email: ${pdfSafeText(customerEmail)}`, {
      x: M + 12,
      y: ly,
      size: 8.5,
      font,
      color: C_INK,
    });
    ly -= 12.5;
  }
  for (const line of addrLines) {
    page.drawText(line, { x: M + 12, y: ly, size: 8.5, font, color: C_MUTED });
    ly -= 12;
  }

  // Right card: Quotation Details
  page.drawRectangle({
    x: rightX,
    y: y - boxH,
    width: rightW,
    height: boxH,
    color: C_MINT,
    borderColor: C_BORDER,
    borderWidth: 0.75,
  });
  page.drawText("QUOTATION DETAILS", {
    x: rightX + 12,
    y: y - 16,
    size: 7.5,
    font: bold,
    color: C_GREEN_DARK,
  });

  const metaRows = [
    ["Quote No:", pdfSafeText(reference)],
    ["Issue Date:", formatDisplayDate(issueDateIso)],
    ["Valid Until:", validity ? formatDisplayDate(validity) : "15 Days from Issue"],
    ["Currency:", "INR (Indian Rupee)"],
  ];
  let ry = y - 33;
  for (const [label, val] of metaRows) {
    page.drawText(label, { x: rightX + 12, y: ry, size: 8.5, font, color: C_MUTED });
    drawRight(val, rightX + rightW - 12, ry, 8.5, bold, C_INK);
    ry -= 15;
  }

  y -= boxH + 18;

  // Line items table
  drawTableHeader();

  items.forEach((item, index) => {
    const descLines = wrapByWidth(item.description, font, 9.2, 236);
    const rowH = Math.max(24, descLines.length * 13 + 11);
    ensureSpace(rowH, true);

    if (index % 2 === 1) {
      page.drawRectangle({
        x: M,
        y: y - rowH,
        width: CW,
        height: rowH,
        color: C_SLATE_BG,
      });
    }
    page.drawLine({
      start: { x: M, y: y - rowH },
      end: { x: M + CW, y: y - rowH },
      thickness: 0.5,
      color: C_BORDER,
    });

    const firstLineY = y - 15;
    page.drawText(String(index + 1), {
      x: M + 10,
      y: firstLineY,
      size: 9,
      font,
      color: C_MUTED,
    });

    let dy = firstLineY;
    for (const line of descLines) {
      page.drawText(line, { x: M + 36, y: dy, size: 9.2, font, color: C_INK });
      dy -= 13;
    }

    const qtyText = Number.isInteger(item.quantity)
      ? String(item.quantity)
      : item.quantity.toFixed(2);
    drawRight(qtyText, M + 318, firstLineY, 9, font, C_INK);
    drawRight(formatInr(item.price), M + 412, firstLineY, 9, font, C_INK);
    drawRight(formatInr(item.amount), M + CW - 10, firstLineY, 9, bold, C_INK);

    y -= rowH;
  });

  y -= 16;

  // Summary block: Amount in words (left) + Totals box (right)
  ensureSpace(125);
  const wordsBoxW = 265;
  const totalsBoxW = CW - wordsBoxW - 14;
  const totalsX = M + wordsBoxW + 14;
  const summaryTopY = y;

  // Left: Amount in Words
  const wordsLines = wrapByWidth(amountInWords(total), bold, 8.5, wordsBoxW - 20);
  const wordsBoxH = Math.max(58, 30 + wordsLines.length * 12);
  page.drawRectangle({
    x: M,
    y: summaryTopY - wordsBoxH,
    width: wordsBoxW,
    height: wordsBoxH,
    color: C_SLATE_BG,
    borderColor: C_BORDER,
    borderWidth: 0.75,
  });
  page.drawText("TOTAL AMOUNT IN WORDS", {
    x: M + 10,
    y: summaryTopY - 15,
    size: 7.5,
    font: bold,
    color: C_GREEN,
  });
  let wy = summaryTopY - 29;
  for (const line of wordsLines) {
    page.drawText(line, { x: M + 10, y: wy, size: 8.5, font: bold, color: C_INK });
    wy -= 12;
  }

  // Right: Totals Table
  const totalsRows = [
    ["Subtotal", `INR ${formatInr(subtotal)}`],
    [`Discount (${discountPercent.toFixed(2)}%)`, `- INR ${formatInr(discount)}`],
    [`GST / Tax (${taxPercent.toFixed(2)}%)`, `INR ${formatInr(tax)}`],
  ];
  let ty = summaryTopY - 12;
  for (const [label, val] of totalsRows) {
    page.drawText(label, { x: totalsX + 6, y: ty, size: 9, font, color: C_MUTED });
    drawRight(val, M + CW - 8, ty, 9, font, C_INK);
    ty -= 17;
  }

  // Grand Total Bar
  const grandBarH = 28;
  page.drawRectangle({
    x: totalsX,
    y: ty - grandBarH + 10,
    width: totalsBoxW,
    height: grandBarH,
    color: C_GREEN,
  });
  page.drawText("GRAND TOTAL", {
    x: totalsX + 10,
    y: ty - 8,
    size: 9.5,
    font: bold,
    color: C_WHITE,
  });
  drawRight(`INR ${formatInr(total)}`, M + CW - 10, ty - 8, 10.5, bold, C_WHITE);

  y = Math.min(summaryTopY - wordsBoxH, ty - grandBarH + 10) - 22;

  // Terms & Notes
  if (terms) {
    const termLines = wrapByWidth(terms, font, 8.5, CW - 16);
    ensureSpace(26 + Math.min(4, termLines.length) * 12);
    page.drawText("TERMS & CONDITIONS", {
      x: M,
      y,
      size: 8.5,
      font: bold,
      color: C_GREEN_DARK,
    });
    y -= 6;
    page.drawLine({
      start: { x: M, y },
      end: { x: M + CW, y },
      thickness: 0.5,
      color: C_BORDER,
    });
    y -= 13;
    for (const line of termLines) {
      ensureSpace(14);
      page.drawText(line || " ", { x: M, y, size: 8.5, font, color: C_INK });
      y -= 12;
    }
    y -= 10;
  }

  if (notes) {
    const noteLines = wrapByWidth(notes, font, 8.5, CW - 16);
    ensureSpace(26 + Math.min(4, noteLines.length) * 12);
    page.drawText("SPECIAL NOTES & SCOPE", {
      x: M,
      y,
      size: 8.5,
      font: bold,
      color: C_GREEN_DARK,
    });
    y -= 6;
    page.drawLine({
      start: { x: M, y },
      end: { x: M + CW, y },
      thickness: 0.5,
      color: C_BORDER,
    });
    y -= 13;
    for (const line of noteLines) {
      ensureSpace(14);
      page.drawText(line || " ", { x: M, y, size: 8.5, font, color: C_INK });
      y -= 12;
    }
    y -= 10;
  }

  // Authorized Signatory block
  ensureSpace(64);
  y -= 8;
  drawRight(`For ${brandName}`, M + CW, y, 9, bold, C_INK);
  y -= 28;
  page.drawLine({
    start: { x: M + CW - 140, y },
    end: { x: M + CW, y },
    thickness: 0.75,
    color: C_MUTED,
  });
  y -= 12;
  drawRight("Authorized Signatory", M + CW, y, 8, font, C_MUTED);

  // Page footer on all pages
  const pages = pdf.getPages();
  const totalPages = pages.length;
  pages.forEach((p, idx) => {
    p.drawLine({
      start: { x: M, y: 42 },
      end: { x: M + CW, y: 42 },
      thickness: 0.5,
      color: C_BORDER,
    });
    p.drawText(serviceAreas, {
      x: M,
      y: 28,
      size: 7.5,
      font,
      color: C_MUTED,
    });
    const pageLabel = `Page ${idx + 1} of ${totalPages}`;
    const labelW = font.widthOfTextAtSize(pageLabel, 7.5);
    p.drawText(pageLabel, {
      x: M + CW - labelW,
      y: 28,
      size: 7.5,
      font,
      color: C_MUTED,
    });
  });

  return pdf.save();
}
