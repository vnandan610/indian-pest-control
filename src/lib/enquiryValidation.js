export const indianMobilePattern = /^[6-9]\d{9}$/;

export function validateEnquiry(data) {
  const errors = {};
  const requiredText = (key, label, min = 2) => {
    if (typeof data[key] !== 'string' || data[key].trim().length < min) errors[key] = `Enter ${label}.`;
  };

  requiredText('name', 'your full name');
  if (typeof data.phone !== 'string' || !indianMobilePattern.test(data.phone.trim())) {
    errors.phone = 'Enter a valid 10-digit Indian mobile number.';
  }
  if (data.email && (typeof data.email !== 'string' || !/^\S+@\S+\.\S+$/.test(data.email.trim()))) {
    errors.email = 'Enter a valid email address.';
  }
  requiredText('city', 'your city');
  requiredText('propertyType', 'the property type');
  requiredText('service', 'a service');
  requiredText('address', 'the service address', 8);
  requiredText('preferredDate', 'a preferred date');
  requiredText('preferredTime', 'a preferred time');

  if (typeof data.notes !== 'string') data.notes = '';
  if (data.website) errors.website = 'Spam detected.';

  return { valid: Object.keys(errors).length === 0, errors };
}
