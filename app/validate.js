// Sign-in input rules. No page or network code here.

// Accept Arabic-Indic and Persian digits as typed on Arabic keyboards.
export const digits = s => String(s)
  .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x0660)
  .replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x06F0)
  .replace(/[\s\-()]/g, '');

// Saudi mobile in any common form, returned as 05xxxxxxxx, or null.
export function mobile(s) {
  const m = digits(s).match(/^(?:\+?966|00966|0)?(5\d{8})$/);
  return m ? '0' + m[1] : null;
}

// Saudi national ID (starts with 1) or residency ID (starts with 2),
// ten digits with a Luhn check digit, or null.
export function nationalId(s) {
  const v = digits(s);
  if (!/^[12]\d{9}$/.test(v)) return null;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    let n = +v[i];
    if (i % 2 === 0) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
  }
  return sum % 10 === 0 ? v : null;
}

// The complex's own numbering is not known yet, so only the shape is checked.
export function recordNumber(s) {
  const v = digits(s);
  return /^\d{4,10}$/.test(v) ? v : null;
}

export const rules = { mobile, record: recordNumber, national: nationalId };
