import test from "node:test";
import assert from "node:assert/strict";
import pdfLib from "../functions/node_modules/pdf-lib/cjs/index.js";
const { PDFDocument } = pdfLib;
import {
  formatInr,
  amountInWords,
  generateQuotePdfBuffer,
} from "../functions/pdfQuote.js";

test("formats numbers using Indian lakh/crore grouping", () => {
  assert.equal(formatInr(500), "500.00");
  assert.equal(formatInr(4500), "4,500.00");
  assert.equal(formatInr(123456.5), "1,23,456.50");
  assert.equal(formatInr(10500000), "1,05,00,000.00");
});

test("converts INR totals into Indian English words", () => {
  assert.equal(
    amountInWords(5310),
    "Indian Rupees Five Thousand Three Hundred Ten Only",
  );
  assert.equal(
    amountInWords(125450.5),
    "Indian Rupees One Lakh Twenty Five Thousand Four Hundred Fifty and Fifty Paise Only",
  );
});

test("generates a valid multi-page Indian-format PDF with special characters", async () => {
  const manyItems = Array.from({ length: 28 }, (_, i) => ({
    description: `Treatment step ${i + 1} — Termite & Cockroach Gel ₹4,500 coverage`,
    quantity: 1,
    price: 1500,
    amount: 1500,
  }));

  const bytes = await generateQuotePdfBuffer({
    reference: "IPC-Q-12345678-ABCD",
    issueDateIso: "2026-12-19",
    validity: "2027-01-03",
    customerName: "Aarav Sharma",
    customerPhone: "9876543210",
    customerEmail: "aarav@example.com",
    customerAddress: "B-12, Okhla Phase 2\nNew Delhi 110020",
    items: manyItems,
    subtotal: 42000,
    discountPercent: 10,
    discount: 4200,
    taxPercent: 18,
    tax: 6804,
    total: 44604,
    terms: "Payment due prior to commencement.\n90-day re-service warranty applies.",
    notes: "Technician will arrive between 10 AM – 12 PM.",
  });

  const header = Buffer.from(bytes.slice(0, 5)).toString("ascii");
  assert.equal(header, "%PDF-");

  const loaded = await PDFDocument.load(bytes);
  assert.ok(loaded.getPageCount() >= 2);
});
