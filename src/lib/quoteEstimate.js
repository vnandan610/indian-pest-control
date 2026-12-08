export const SERVICE_PRICING = {
  'Cockroach Control': { base: 999, perSqFt: 0.45, note: 'Includes gel baiting + crack & crevice spray' },
  'Rodent Control': { base: 1199, perSqFt: 0.5, note: 'Includes entry-point inspection, traps & stations' },
  'Termite Control': { base: 2499, perSqFt: 2.2, note: 'Drill-and-inject barrier or pre-construction soil treatment' },
  'Bedbug Control': { base: 1599, perSqFt: 0.9, note: 'Two-visit low-odour treatment plan' },
  'Mosquito Control': { base: 1199, perSqFt: 0.4, note: 'Breeding-source larviciding + targeted misting' },
  'Fumigation': { base: 3499, perSqFt: 1.5, note: 'Certified commercial/warehouse application & clearance' },
  'Wood Borer Control': { base: 1499, perSqFt: 0.85, note: 'Syringe injection & surface preservative coating' },
  'General Pest Control': { base: 1299, perSqFt: 0.55, note: 'Comprehensive coverage for common household pests' }
};

const PROPERTY_MULTIPLIERS = {
  Residential: 1,
  Commercial: 1.25,
  Industrial: 1.35,
  Institutional: 1.2
};

export function estimateQuoteRange({ service, propertyType, areaSqFt }) {
  const rule = SERVICE_PRICING[service];
  if (!rule) return null;

  const parsedArea = Number(areaSqFt);
  const area = Number.isFinite(parsedArea) && parsedArea > 0 ? Math.min(parsedArea, 100000) : 1000;
  const multiplier = PROPERTY_MULTIPLIERS[propertyType] ?? 1;

  const extraSqFt = Math.max(0, area - 800);
  const rawMid = (rule.base + extraSqFt * rule.perSqFt) * multiplier;
  const min = Math.max(500, Math.round((rawMid * 0.85) / 50) * 50);
  const max = Math.max(min + 300, Math.round((rawMid * 1.2) / 50) * 50);

  return {
    min,
    max,
    areaUsed: area,
    isDefaultArea: !(Number.isFinite(parsedArea) && parsedArea > 0),
    note: rule.note
  };
}
