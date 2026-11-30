// Joins live name fields into one line of badge text (JavaScript half of BadgeGenerator docs/pipeline/text-fit.md).

export const LIVE_FIELDS = ['prefix', 'firstName', 'lastName', 'suffix'];

/** A csv layer bound to a name field through `field` or `parts`. */
export function isLiveLayer(layer) {
  return layer.type === 'csv' && (Array.isArray(layer.parts) || LIVE_FIELDS.includes(layer.field));
}

/** The layer's parts as [{field, sep}]; a single `field` becomes a one-part list. */
export function layerParts(layer) {
  if (Array.isArray(layer.parts)) return layer.parts.map(p => ({ field: p.field || '', sep: p.sep || '' }));
  return [{ field: layer.field || '', sep: '' }];
}

/** NFC-normalize, trim, and collapse runs of whitespace to one space. */
export function normalize(value) {
  return (value || '').normalize('NFC').split(/\s+/).filter(Boolean).join(' ');
}

/** Drop empty parts; every part after the first adds its separator. */
export function join(layer, values) {
  let out = '';
  for (const part of layerParts(layer)) {
    const value = normalize(values[part.field]);
    if (!value) continue;
    out += out ? part.sep + value : value;
  }
  return out;
}

/** The live layers of a card side, lowest z first. */
export function liveLayers(layers) {
  return (layers || []).filter(isLiveLayer).sort((a, b) => (a.z || 0) - (b.z || 0));
}

/** Fields the layers use, in prefix, firstName, lastName, suffix order. */
export function fieldsUsed(layers) {
  const used = new Set(layers.flatMap(layer => layerParts(layer).map(p => p.field)));
  return LIVE_FIELDS.filter(f => used.has(f));
}
