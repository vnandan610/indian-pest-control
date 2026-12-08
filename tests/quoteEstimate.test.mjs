import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateQuoteRange } from '../src/lib/quoteEstimate.js';

test('returns a valid indicative quote range for known services', () => {
  const estimate = estimateQuoteRange({
    service: 'Termite Control',
    propertyType: 'Residential',
    areaSqFt: 1500
  });
  assert.ok(estimate);
  assert.ok(estimate.min > 0);
  assert.ok(estimate.max > estimate.min);
  assert.equal(estimate.areaUsed, 1500);
  assert.equal(estimate.isDefaultArea, false);
});

test('falls back to default area when areaSqFt is blank and returns null for unknown service', () => {
  const estimate = estimateQuoteRange({
    service: 'Cockroach Control',
    propertyType: 'Commercial',
    areaSqFt: ''
  });
  assert.ok(estimate);
  assert.equal(estimate.isDefaultArea, true);
  assert.equal(estimate.areaUsed, 1000);
  assert.equal(estimateQuoteRange({ service: 'Unknown', propertyType: 'Residential', areaSqFt: 1000 }), null);
});
