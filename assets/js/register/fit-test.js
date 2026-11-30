// Checks the browser's text-fit rule against the cases BadgeGenerator's Python compositor generated.
import { join } from './join.js';
import { fit, loadBadgeFont, place } from './fit.js';

const TOLERANCE = 0.5;   // px, for width, x and baseline

async function run() {
  const data = JSON.parse(document.getElementById('fit-cases').textContent);
  const body = document.querySelector('#fit-table tbody');
  const summary = document.getElementById('fit-summary');
  try { await loadBadgeFont(); } catch {
    summary.textContent = 'FAIL: the badge font (bold Arial) is not available in this browser.';
    document.title = 'FAIL font';
    return;
  }
  const ctx = document.createElement('canvas').getContext('2d');
  const layers = Object.fromEntries(data.layers.map(l => [l.id, l]));
  let passed = 0, total = 0, skipped = 0;

  for (const c of data.cases) {
    c.expected.forEach((exp, index) => {
      const layer = layers[exp.layer];
      const text = join(layer, c.values);
      const problems = [];
      let got = { size: null, fits: true, width: 0 }, pos = { x: null, baseline: null };
      if (text !== exp.text) problems.push('text');
      if (text) {
        got = fit(ctx, layer, text);
        pos = place(ctx, layer, text, got.size);
        if (got.size !== exp.size) problems.push('size');
        if (got.fits !== exp.fits) problems.push('fits');
        if (!c.unsupported) {
          if (Math.abs(got.width - exp.width) > TOLERANCE) problems.push('width');
          if (Math.abs(pos.x - exp.x) > TOLERANCE) problems.push('x');
          if (Math.abs(pos.baseline - exp.baseline) > TOLERANCE) problems.push('baseline');
        }
      }
      // A character the font lacks is drawn by a fallback font in the browser; only its text must match.
      const ok = c.unsupported ? !problems.includes('text') : problems.length === 0;
      if (c.unsupported) skipped++;
      total++;
      if (ok) passed++;
      const row = document.createElement('tr');
      const f = v => (typeof v === 'number' ? v.toFixed(2) : v ?? '—');
      row.innerHTML = `<td>${c.id}</td><td>${index + 1}</td><td>${text || '—'}</td><td>${got.size ?? '—'}</td>` +
        `<td>${got.fits ? 'yes' : 'no'}</td><td>${f(exp.width)} / ${f(got.width)}</td><td>${f(pos.x)}</td>` +
        `<td>${f(exp.baseline)} / ${f(pos.baseline)}</td>` +
        `<td style="color:${ok ? '#1b5e20' : '#b71c1c'};font-weight:700">${ok ? 'PASS' : 'FAIL ' + problems.join(', ')}${c.unsupported ? ' (text only)' : ''}</td>`;
      body.appendChild(row);
    });
  }
  const verdict = passed === total ? `PASS ${passed}/${total}` : `FAIL ${total - passed}/${total}`;
  summary.textContent = `${verdict} (tolerance ${TOLERANCE}px; ${skipped} line(s) with a character the font lacks are checked for text only). Fixture: ${data.template}, font ${data.font}.`;
  document.title = verdict;
}

run();
