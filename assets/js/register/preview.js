// Draws the badge preview: BadgeGenerator-rendered badge and card images, with live name text on the card.
import { drawText, previewSize } from './fit.js';

const imageCache = new Map();

export function loadImage(url) {
  if (!imageCache.has(url)) {
    imageCache.set(url, new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Could not load ${url}`));
      img.src = url;
    }));
  }
  return imageCache.get(url);
}

const LABEL = "← Won't print like this";

/**
 * Draw the trimmed card (in card template pixels minus bleed) onto cardCanvas, then the trimmed badge
 * with that card in its slot onto badgeCanvas.
 */
export function drawPreview({ cardCanvas, badgeCanvas, category, cardImg, badgeImg, results }) {
  const card = category.card;
  const badge = category.badge;

  // Card: draw in card template coordinates, shifted so the trimmed area starts at 0,0.
  cardCanvas.width = card.w;
  cardCanvas.height = card.h;
  const c = cardCanvas.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(cardImg, 0, 0, card.w, card.h);
  c.translate(-card.bleed, -card.bleed);
  let labelled = false;
  for (const r of results) {
    if (!r.text) continue;
    const layer = r.layer;
    if (r.fits) {
      drawText(c, layer, r.text, r.size, layer.color || '#ffffff');
      continue;
    }
    const { size } = previewSize(c, layer, r.text);
    drawText(c, layer, r.text, size, '#ff5c5c');
    c.save();
    c.strokeStyle = '#ff5c5c';
    c.lineWidth = 5;
    c.setLineDash([16, 10]);
    c.strokeRect(layer.x, layer.y, layer.width, layer.height);
    c.restore();
    if (!labelled) {
      labelled = true;
      const lx = layer.x + layer.width + 14;
      const ly = layer.y + layer.height / 2;
      c.fillStyle = 'rgba(0, 0, 0, 0.8)';
      c.fillRect(lx, ly - 26, 340, 52);
      c.fillStyle = '#ff5c5c';
      c.font = 'bold 30px sans-serif';
      c.textBaseline = 'alphabetic';
      c.fillText(LABEL, lx + 12, ly + 10);
    }
  }

  // Badge: trimmed badge, then the trimmed card where its slot is.
  badgeCanvas.width = badge.w;
  badgeCanvas.height = badge.h;
  const b = badgeCanvas.getContext('2d');
  b.drawImage(badgeImg, 0, 0, badge.w, badge.h);
  const slot = category.cardSlot;
  b.drawImage(cardCanvas, slot.x + card.bleed - badge.bleed, slot.y + card.bleed - badge.bleed);
}
