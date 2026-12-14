// Turns a phone number or email into something that matches however it was typed.
// Phones compare by their last nine digits, so +62 812… and 0812… count as the same person.
export function contactKey(raw) {
  const v = String(raw).trim().toLowerCase().replace(/\s+/g, '');
  if (/^[^@]+@[^@]+$/.test(v)) return v;
  const digits = v.replace(/\D/g, '');
  if (digits.length >= 7 && !/[a-z]/.test(v)) return digits.slice(-9);
  return v.replace(/^@/, '');
}
