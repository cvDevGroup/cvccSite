// Works out the registration form state (EMPTY, FITS, TOO_LONG, OVERRIDE_FITS, OVERRIDE_TOO_LONG) from the inputs.
import { LIVE_FIELDS, join, normalize } from './join.js';
import { fit } from './fit.js';

/** A field's printed value: its override when one is entered and differs from the original. */
export function printedValues(originals, overrides) {
  const out = {};
  for (const field of LIVE_FIELDS) {
    const override = normalize(overrides[field]);
    out[field] = override && override !== normalize(originals[field]) ? overrides[field] : originals[field] || '';
  }
  return out;
}

export function overrideActive(originals, overrides) {
  return LIVE_FIELDS.some(f => normalize(overrides[f]) && normalize(overrides[f]) !== normalize(originals[f]));
}

/** Characters outside the badge font's character set (ranges of [start, end] code points). */
export function unsupportedCharacters(text, ranges) {
  if (!ranges || !ranges.length) return [];
  const out = [];
  for (const ch of text || '') {
    const code = ch.codePointAt(0);
    if (/\s/.test(ch)) continue;
    let lo = 0, hi = ranges.length - 1, found = false;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (code < ranges[mid][0]) hi = mid - 1;
      else if (code > ranges[mid][1]) lo = mid + 1;
      else { found = true; break; }
    }
    if (!found) out.push(ch);
  }
  return out;
}

const FORMULA_START = /^[=+\-@]/;

export function computeState({ originals, overrides, layers, ctx, charset }) {
  const printed = printedValues(originals, overrides);
  const active = overrideActive(originals, overrides);
  const results = layers.map(layer => {
    const text = join(layer, printed);
    return { layer, text, ...(text ? fit(ctx, layer, text) : { size: layer.fontSize, fits: true, width: 0 }) };
  });

  const typed = LIVE_FIELDS.flatMap(f => [originals[f], overrides[f]]);
  const charWarnings = [...new Set(typed.flatMap(v => unsupportedCharacters(normalize(v), charset)))];
  const formulaFields = LIVE_FIELDS.filter(f => FORMULA_START.test(normalize(originals[f])) || FORMULA_START.test(normalize(overrides[f])));

  let state;
  if (!normalize(printed.firstName) && !normalize(printed.lastName)) state = 'EMPTY';
  else if (results.every(r => r.fits)) state = active ? 'OVERRIDE_FITS' : 'FITS';
  else state = active ? 'OVERRIDE_TOO_LONG' : 'TOO_LONG';

  const blocked = state === 'EMPTY' || state.endsWith('TOO_LONG') || formulaFields.length > 0;
  return { state, printed, active, results, charWarnings, formulaFields, blocked };
}
