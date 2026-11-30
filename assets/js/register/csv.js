// Builds the BadgeGenerator CSV row a sign-up would produce (one row per person, the card).
import { LIVE_FIELDS, normalize } from './join.js';

export const HEADER = ['name', 'role', 'template', 'prints', 'category', 'prefix', 'firstName', 'lastName', 'suffix',
  'requestedPrefix', 'requestedFirstName', 'requestedLastName', 'requestedSuffix'];

/** RFC 4180 quoting. */
export function quote(value) {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function buildRow(category, originals, printed) {
  const p = Object.fromEntries(LIVE_FIELDS.map(f => [f, normalize(printed[f])]));
  const name = [p.prefix, p.firstName, p.lastName].filter(Boolean).join(' ') + (p.suffix ? `, ${p.suffix}` : '');
  const requested = f => (p[f] !== normalize(originals[f]) ? normalize(originals[f]) : '');
  const row = [name, category.role, category.cardTemplate, '1', category.id, p.prefix, p.firstName, p.lastName, p.suffix,
    requested('prefix'), requested('firstName'), requested('lastName'), requested('suffix')];
  return `${HEADER.join(',')}\n${row.map(quote).join(',')}`;
}
