import test from "node:test";
import assert from "node:assert/strict";
import { calculateQuote, money } from "../functions/quote.js";

test("calculates subtotal, discount, tax and total precisely", () => {
  const quote = calculateQuote(
    [
      { description: "Inspection", quantity: 1, price: 1500 },
      { description: "Gel treatment", quantity: 2, price: 750 },
    ],
    18,
    10,
  );

  assert.equal(quote.subtotal, 3000);
  assert.equal(quote.discount, 300);
  assert.equal(quote.taxable, 2700);
  assert.equal(quote.tax, 486);
  assert.equal(quote.total, 3186);
});

test("rejects invalid numeric input as zero", () => {
  assert.equal(money("not-a-number"), 0);
  assert.equal(
    calculateQuote([{ description: "Item", quantity: -2, price: 100 }], 0, 0)
      .total,
    0,
  );
});

test("clamps tax and discount percentages to 0..100", () => {
  const quote = calculateQuote(
    [{ description: "Termite barrier", quantity: 1, price: 2000 }],
    150,
    150,
  );
  assert.equal(quote.discount, 2000);
  assert.equal(quote.taxable, 0);
  assert.equal(quote.total, 0);
});
