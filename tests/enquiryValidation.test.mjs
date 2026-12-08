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

test('normalizes +91 mobile numbers and validates optional areaSqFt and calendar dates', () => {
  const validWithPrefix = validateEnquiry({
    name: 'Meera Nair', phone: '+91 98765 43210', email: '',
    city: 'Noida', propertyType: 'Commercial', areaSqFt: '2500',
    service: 'Termite Control', address: 'Plot 14, Sector 62, Noida',
    preferredDate: '2026-12-15', preferredTime: '10:00 AM – 12:00 PM', notes: '', website: ''
  });
  assert.equal(validWithPrefix.valid, true);

  const invalidDateAndArea = validateEnquiry({
    name: 'Meera Nair', phone: '9876543210',
    city: 'Noida', propertyType: 'Commercial', areaSqFt: '-50',
    service: 'Termite Control', address: 'Plot 14, Sector 62, Noida',
    preferredDate: '2026-02-30', preferredTime: '10:00 AM – 12:00 PM'
  });
  assert.equal(invalidDateAndArea.valid, false);
  assert.ok(invalidDateAndArea.errors.areaSqFt);
  assert.ok(invalidDateAndArea.errors.preferredDate);
});
