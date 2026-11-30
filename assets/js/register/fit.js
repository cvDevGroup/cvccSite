// Fits and places badge name text in a box (JavaScript half of BadgeGenerator docs/pipeline/text-fit.md).
// Must match python/text_fit.py: advance width, no kerning, fontStep shrinking clamped to minFontSize,
// and a baseline from the font's ascent/descent.

export const FONT_FAMILY = 'CVCC Badge Name';
const DEFAULT_STEP = 4;

/** Load bold Arial under our own family name, so a missing font fails loudly instead of falling back. */
export async function loadBadgeFont() {
  const face = new FontFace(FONT_FAMILY, 'local("Arial Bold"), local("Arial-BoldMT"), local("Liberation Sans Bold"), local("LiberationSans-Bold")', { weight: '700' });
  await face.load();
  document.fonts.add(face);
}

export const fontString = size => `bold ${size}px "${FONT_FAMILY}"`;

function setFont(ctx, size) {
  ctx.font = fontString(size);
  ctx.fontKerning = 'none';
}

export function advanceWidth(ctx, text, size) {
  setFont(ctx, size);
  return ctx.measureText(text).width;
}

/** {size, fits, width}: start at fontSize, step down by fontStep, clamp the last step to minFontSize. */
export function fit(ctx, layer, text) {
  const minimum = layer.minFontSize;
  const step = layer.fontStep || DEFAULT_STEP;
  let size = layer.fontSize;
  for (;;) {
    const width = advanceWidth(ctx, text, size);
    if (width <= layer.width) return { size, fits: true, width };
    if (size === minimum) return { size, fits: false, width };
    size = Math.max(size - step, minimum);
  }
}

/** Preview only: below the minimum keep shrinking to half the minimum, then clip. */
export function previewSize(ctx, layer, text) {
  const floor = Math.floor(layer.minFontSize / 2);
  const step = layer.fontStep || DEFAULT_STEP;
  let size = layer.minFontSize;
  while (size > floor && advanceWidth(ctx, text, size) > layer.width) size = Math.max(size - step, floor);
  return { size, clipped: advanceWidth(ctx, text, size) > layer.width };
}

/** {x, baseline} in template pixels. */
export function place(ctx, layer, text, size) {
  setFont(ctx, size);
  const metrics = ctx.measureText(text);
  const width = metrics.width;
  let x = layer.x;
  if (layer.align === 'center') x = layer.x + (layer.width - width) / 2;
  else if (layer.align === 'right') x = layer.x + layer.width - width;
  const ascent = metrics.fontBoundingBoxAscent;
  const descent = metrics.fontBoundingBoxDescent;
  return { x, baseline: layer.y + (layer.height - (ascent + descent)) / 2 + ascent };
}

/** Draw text with the badge font, clipped to the layer box. */
export function drawText(ctx, layer, text, size, color) {
  const { x, baseline } = place(ctx, layer, text, size);
  ctx.save();
  ctx.beginPath();
  ctx.rect(layer.x, layer.y, layer.width, layer.height);
  ctx.clip();
  setFont(ctx, size);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(text, x, baseline);
  ctx.restore();
}
