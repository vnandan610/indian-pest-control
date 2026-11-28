import test from 'node:test';
import assert from 'node:assert/strict';
import { validateEnquiry } from '../src/lib/enquiryValidation.js';

test('accepts a complete valid enquiry', () => {
  const result = validateEnquiry({
    name: 'Aarav Sharma', phone: '9876543210', email: 'aarav@example.com',
    city: 'Delhi', propertyType: 'Residential', service: 'Cockroach Control',
    address: 'A-12, Okhla Industrial Area, New Delhi', preferredDate: '2026-12-01',
    preferredTime: '10:00 AM – 12:00 PM', notes: '', website: ''
  });
  assert.equal(result.valid, true);
});

test('rejects invalid mobile and missing address', () => {
  const result = validateEnquiry({ name: 'A', phone: '12345', city: '', propertyType: '', service: '', address: 'short', preferredDate: '', preferredTime: '' });
  assert.equal(result.valid, false);
  assert.ok(result.errors.phone);
  assert.ok(result.errors.address);
});

test('rejects honeypot submissions', () => {
  const result = validateEnquiry({ name: 'Test', phone: '9876543210', city: 'Delhi', propertyType: 'Residential', service: 'Rodent Control', address: 'Full test address 123', preferredDate: '2026-12-01', preferredTime: 'Morning', website: 'spam' });
  assert.equal(result.valid, false);
});
