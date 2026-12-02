export function normalizeContact(value: string): string {
  const trimmed = value.trim();
  const digits = trimmed.replace(/[\s()-]/g, '');
  if (/^(\+?504)?\d{8}$/.test(digits) && !trimmed.includes('@')) return `+504${digits.replace(/^\+?504/, '')}`;
  return trimmed.toLowerCase();
}

export function isValidEmail(value: string): boolean { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()); }
export function isValidHondurasPhone(value: string): boolean { return /^(?:\+?504)?\d{8}$/.test(value.replace(/[\s()-]/g, '')); }
export function isValidContact(value: string): boolean { return isValidEmail(value) || isValidHondurasPhone(value); }
export function isStrongPassword(value: string): boolean { return value.length >= 8 && /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(value) && /\d/.test(value); }
export function passwordStrength(value: string): 0 | 1 | 2 | 3 {
  if (!value) return 0;
  const score = Number(value.length >= 8) + Number(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(value)) + Number(/\d/.test(value)) + Number(/[^A-Za-z0-9]/.test(value));
  return score <= 1 ? 1 : score <= 2 ? 2 : 3;
}
