/**
 * Enterprise ("talk to sales") plans have no online checkout. The admin stores a
 * sales contact on the plan, and the "Talk to sales" button opens it.
 *
 * The contact can be a link, an email address, or a WhatsApp number.
 */
export const isSalesPlan = (plan: any): boolean => plan?.pricing_mode === 'contact_sales';

export const salesHref = (contact?: string | null): string => {
  const c = String(contact || '').trim();
  if (!c) return '';
  if (/^https?:\/\//i.test(c)) return c;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return `mailto:${c}`;
  const digits = c.replace(/\D/g, '');
  if (digits.length >= 8 && digits.length <= 15) return `https://wa.me/${digits}`;
  return '';
};

/** "one item per line" text -> trimmed, non-empty lines */
export const toLines = (text?: string | null): string[] =>
  String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

/** "Marketing | Custom" lines -> [{ label, value }] (the separator can be | or :) */
export const parseRates = (text?: string | null): { label: string; value: string }[] =>
  toLines(text).map((line) => {
    const m = line.match(/^(.*?)\s*[|:]\s*(.+)$/);
    return m ? { label: m[1], value: m[2] } : { label: line, value: 'Custom' };
  });

/** Enterprise plans always go after the normal priced plans. */
export const sortPlansForDisplay = <T extends { pricing_mode?: string; price?: any }>(plans: T[]): T[] =>
  [...plans].sort((a, b) => {
    const as = a.pricing_mode === 'contact_sales' ? 1 : 0;
    const bs = b.pricing_mode === 'contact_sales' ? 1 : 0;
    if (as !== bs) return as - bs;
    return Number(a.price ?? 0) - Number(b.price ?? 0);
  });
