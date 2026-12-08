export const indianMobilePattern = /^[6-9]\d{9}$/;

export function normalizeIndianPhone(value) {
  if (typeof value !== 'string') return '';
  const digits = value.replace(/[^\d]/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function validateEnquiry(data) {
  const errors = {};
  const requiredText = (key, label, min = 2) => {
    if (typeof data[key] !== 'string' || data[key].trim().length < min) errors[key] = `Enter ${label}.`;
  };

  requiredText('name', 'your full name');
  const normalizedPhone = normalizeIndianPhone(typeof data.phone === 'string' ? data.phone : '');
  if (!indianMobilePattern.test(normalizedPhone)) {
    errors.phone = 'Enter a valid 10-digit Indian mobile number.';
  }
  if (data.email && (typeof data.email !== 'string' || !/^\S+@\S+\.\S+$/.test(data.email.trim()))) {
    errors.email = 'Enter a valid email address.';
  }
  requiredText('city', 'your city');
  requiredText('propertyType', 'the property type');
  requiredText('service', 'a service');
  requiredText('address', 'the service address', 8);

  if (!isValidIsoDate(typeof data.preferredDate === 'string' ? data.preferredDate.trim() : '')) {
    errors.preferredDate = 'Select a preferred date.';
  }
  requiredText('preferredTime', 'a preferred time');

  if (data.areaSqFt !== undefined && data.areaSqFt !== null && String(data.areaSqFt).trim() !== '') {
    const area = Number(data.areaSqFt);
    if (!Number.isFinite(area) || area <= 0 || area > 1_000_000) {
      errors.areaSqFt = 'Enter a valid area in sq ft (1 to 1,000,000).';
    }
  }

  if (typeof data.notes !== 'string') data.notes = '';
  if (data.website) errors.website = 'Spam detected.';

  return { valid: Object.keys(errors).length === 0, errors };
}
