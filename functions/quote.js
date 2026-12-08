export function money(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.round((number + Number.EPSILON) * 100) / 100;
}

export function calculateQuote(items, taxPercent, discountPercent) {
  const normalizedItems = items.map((item) => {
    const quantity = Math.max(0, money(item.quantity));
    const price = Math.max(0, money(item.price));
    const amount = money(quantity * price);
    return {
      description: String(item.description ?? "")
        .trim()
        .slice(0, 240),
      quantity,
      price,
      amount,
    };
  });

  const safeDiscountPercent = Math.min(100, Math.max(0, money(discountPercent)));
  const safeTaxPercent = Math.min(100, Math.max(0, money(taxPercent)));

  const subtotal = money(
    normalizedItems.reduce((sum, item) => sum + item.amount, 0),
  );
  const discount = money(subtotal * (safeDiscountPercent / 100));
  const taxable = money(subtotal - discount);
  const tax = money(taxable * (safeTaxPercent / 100));
  const total = money(taxable + tax);

  return { items: normalizedItems, subtotal, discount, taxable, tax, total };
}
