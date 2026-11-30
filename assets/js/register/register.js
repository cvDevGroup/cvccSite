// Wires the /register/ demo form: category picker, name inputs, short-name overrides, live badge preview, mock submit.
import { LIVE_FIELDS, fieldsUsed, liveLayers, normalize } from './join.js';
import { loadBadgeFont } from './fit.js';
import { computeState } from './state.js';
import { drawPreview, loadImage } from './preview.js';
import { buildRow } from './csv.js';

const NICE = { prefix: 'title', firstName: 'first name', lastName: 'last name', suffix: 'suffix' };
const EMAIL = 'codecamp@cvdevgroup.org';

const $ = id => document.getElementById(id);
const originalInput = f => $(`reg-${f}`);
const overrideInput = f => $(`reg-o-${f}`);

function lineLabel(index) {
  return `line ${index + 1}`;
}

async function start() {
  const dataEl = $('register-data');
  if (!dataEl) return;
  const data = JSON.parse(dataEl.textContent);
  const form = $('register-form');
  const messages = $('register-messages');
  const submit = $('register-submit');
  const why = $('register-submit-why');
  const measure = document.createElement('canvas').getContext('2d');

  let fontReady = true;
  try { await loadBadgeFont(); } catch { fontReady = false; }

  const categories = data.categories.map(c => ({ ...c, layers: liveLayers(c.cardLayers) }));
  let category = categories[0];
  let clearedNote = '';
  let images = null;
  let drawToken = 0;

  // Category radio buttons
  const group = $('register-categories');
  for (const c of categories) {
    const label = document.createElement('label');
    label.className = 'register-category';
    label.innerHTML = `<input type="radio" name="category" value="${c.id}"><span>${c.label}</span>`;
    const radio = label.querySelector('input');
    radio.checked = c === category;
    radio.addEventListener('change', () => selectCategory(c.id));
    group.appendChild(label);
  }

  function values(get) {
    return Object.fromEntries(LIVE_FIELDS.map(f => [f, get(f).value]));
  }

  function showFields() {
    const used = fieldsUsed(category.layers);
    form.querySelectorAll('[data-field]').forEach(el => { el.hidden = !used.includes(el.dataset.field); });
    document.querySelectorAll('.register-category').forEach(l => l.classList.toggle('active', l.querySelector('input').checked));
  }

  async function selectCategory(id) {
    category = categories.find(c => c.id === id);
    const radio = group.querySelector(`input[value="${id}"]`);
    if (radio) radio.checked = true;
    showFields();
    const token = ++drawToken;
    const [cardImg, badgeImg] = await Promise.all([loadImage(category.card.url), loadImage(category.badge.url)]);
    if (token !== drawToken) return;
    images = { cardImg, badgeImg };
    render();
  }

  function render() {
    const originals = values(originalInput);
    const overrides = values(overrideInput);
    const st = computeState({ originals, overrides, layers: category.layers, ctx: measure, charset: data.charset });
    const failing = st.results.filter(r => !r.fits);
    const failingFields = new Set(failing.flatMap(r => (r.layer.parts || [{ field: r.layer.field }]).map(p => p.field)));

    for (const f of LIVE_FIELDS) {
      const bad = (st.state === 'TOO_LONG' && failingFields.has(f)) || st.formulaFields.includes(f);
      originalInput(f).setAttribute('aria-invalid', bad ? 'true' : 'false');
      overrideInput(f).setAttribute('aria-invalid', st.state === 'OVERRIDE_TOO_LONG' && failingFields.has(f) ? 'true' : 'false');
      overrideInput(f).placeholder = normalize(originals[f]);
    }
    const anyOverride = LIVE_FIELDS.some(f => overrideInput(f).value);
    $('register-overrides').hidden = !(st.state.endsWith('TOO_LONG') || anyOverride);

    const lines = failing.map(r => lineLabel(category.layers.indexOf(r.layer))).join(' and ');
    const mail = `<a href="mailto:${EMAIL}">${EMAIL}</a>`;
    let html = clearedNote ? `<p class="register-note">${clearedNote}</p>` : '';
    if (!fontReady) html += '<p class="register-warn"><span aria-hidden="true">⚠</span> The badge font isn\'t available on this device, so we can\'t check whether your name fits.</p>';
    if (st.state === 'TOO_LONG') html += `<p class="register-warn"><span aria-hidden="true">⚠</span> Your name is too long for ${lines} of your badge. Enter a short name below. Want the long one printed? Email ${mail}.</p>`;
    if (st.state === 'OVERRIDE_TOO_LONG') html += `<p class="register-warn"><span aria-hidden="true">⚠</span> Your short name still doesn't fit ${lines}.</p>`;
    if (st.state === 'OVERRIDE_FITS') html += `<p class="register-ok"><span aria-hidden="true">✓</span> Your short name will print. Email ${mail} to request the long one.</p>`;
    if (st.charWarnings.length) html += `<p class="register-warn"><span aria-hidden="true">⚠</span> These characters may not print correctly on your badge: ${st.charWarnings.join(' ')}. Email ${mail} and we'll sort it out.</p>`;
    if (st.formulaFields.length) html += '<p class="register-warn"><span aria-hidden="true">⚠</span> Names can\'t start with =, +, - or @.</p>';
    if (messages.innerHTML !== html) messages.innerHTML = html;

    const blocked = st.blocked || !fontReady;
    submit.setAttribute('aria-disabled', blocked ? 'true' : 'false');
    why.textContent = st.state === 'EMPTY' ? 'Enter a first or last name.' : blocked ? 'Fix your badge name above to sign up.' : '';

    $('register-fit').innerHTML = st.results.map((r, i) =>
      `<div>Line ${i + 1}: ${r.text ? `${r.size}px ${r.fits ? '✓' : '✗'} <span class="register-hint">(min ${r.layer.minFontSize})</span>` : '—'}</div>`).join('');

    if (images) {
      drawPreview({ cardCanvas: $('register-card'), badgeCanvas: $('register-badge'), category, results: st.results, ...images });
      const said = st.results.map((r, i) => `${r.text || 'empty'} on ${lineLabel(i)}`).join(', ');
      $('register-badge').setAttribute('aria-label', `Badge preview for ${category.label}: ${said}`);
    }
    return st;
  }

  for (const f of LIVE_FIELDS) {
    originalInput(f).addEventListener('input', () => {
      clearedNote = '';
      if (overrideInput(f).value) {
        overrideInput(f).value = '';
        clearedNote = `Short ${NICE[f]} cleared because you changed your ${NICE[f]}.`;
      }
      render();
    });
    overrideInput(f).addEventListener('input', () => { clearedNote = ''; render(); });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const st = render();
    if (submit.getAttribute('aria-disabled') === 'true') { messages.focus(); return; }
    $('register-row').textContent = buildRow(category, values(originalInput), st.printed);
    $('register-dialog').showModal();
  });
  $('register-close').addEventListener('click', () => $('register-dialog').close());
  $('register-copy').addEventListener('click', () => navigator.clipboard?.writeText($('register-row').textContent));

  await selectCategory(category.id);
  document.documentElement.dataset.registerReady = 'true';
}

start();
