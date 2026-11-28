// Honest Friday - the deal finder's behaviour.
// Renders the deal grid from deals.js, wires search + category/store/discount
// filters + sorting, and a hash-routed detail view for each deal (#/deal/<id>).
// Everything runs locally from the files in app/; nothing is fetched.

import { DEALS, CHECKED_LABEL } from './deals.js';
import { money, saved, percentOff, verdictOf, bandTest, DISCOUNT_BANDS } from './format.js';

const els = {
  q: document.getElementById('q'),
  store: document.getElementById('store'),
  discount: document.getElementById('discount'),
  sort: document.getElementById('sort'),
  chips: document.getElementById('chips'),
  grid: document.getElementById('grid'),
  empty: document.getElementById('empty'),
  reset: document.getElementById('reset-filters'),
  detail: document.getElementById('detail'),
  count: document.getElementById('count-line'),
};

const state = { q: '', category: 'All', store: 'All stores', discount: 'any', sort: 'verdict' };

function esc(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function categories() {
  const seen = [];
  for (const d of DEALS) if (!seen.includes(d.category)) seen.push(d.category);
  return seen;
}

function stores() {
  return [...new Set(DEALS.map((d) => d.store))].sort();
}

function buildControls() {
  els.store.innerHTML =
    '<option>All stores</option>' + stores().map((s) => `<option>${esc(s)}</option>`).join('');
  els.discount.innerHTML = DISCOUNT_BANDS.map(
    ([key, label]) => `<option value="${key}">${esc(label)}</option>`,
  ).join('');
  const cats = ['All', ...categories()];
  els.chips.innerHTML = cats
    .map((c) => {
      const n = c === 'All' ? DEALS.length : DEALS.filter((d) => d.category === c).length;
      const pressed = state.category === c ? 'true' : 'false';
      return `<button type="button" class="chip" data-cat="${esc(c)}" aria-pressed="${pressed}">${esc(c)} <span class="n">${n}</span></button>`;
    })
    .join('');
  for (const chip of els.chips.querySelectorAll('.chip')) {
    chip.addEventListener('click', () => {
      state.category = chip.dataset.cat;
      buildControls();
      render();
    });
  }
}

function visibleDeals() {
  const test = bandTest(state.discount);
  const q = state.q.trim().toLowerCase();
  const list = DEALS.filter((d) => {
    if (state.category !== 'All' && d.category !== state.category) return false;
    if (state.store !== 'All stores' && d.store !== state.store) return false;
    if (!test(d)) return false;
    if (q && !(d.product + ' ' + d.store + ' ' + d.category).toLowerCase().includes(q)) return false;
    return true;
  });
  // Every comparator ends with a product-name tiebreak so equal deals keep
  // one deterministic order instead of depending on the engine's sort.
  const byName = (a, b) => a.product.localeCompare(b.product);
  const by = {
    verdict: (a, b) =>
      verdictOf(a).rank - verdictOf(b).rank || percentOff(b) - percentOff(a) || byName(a, b),
    percent: (a, b) => percentOff(b) - percentOff(a) || byName(a, b),
    saved: (a, b) => saved(b) - saved(a) || byName(a, b),
    'price-low': (a, b) => a.sale - b.sale || byName(a, b),
    'price-high': (a, b) => b.sale - a.sale || byName(a, b),
  };
  return list.sort(by[state.sort] || by.verdict);
}

function cardHtml(d) {
  const v = verdictOf(d);
  return `<article class="card">
    <div class="card-top">
      <span class="store">${esc(d.store)}</span>
      <span class="off">${percentOff(d)}% off</span>
    </div>
    <h3><a href="#/deal/${esc(d.id)}">${esc(d.product)}</a></h3>
    <p class="cat">${esc(d.category)}</p>
    <div class="prices">
      <span class="sale">${money(d.sale)}</span>
      <span class="usual">${money(d.usual)}</span>
      <span class="save">Save ${money(saved(d))}</span>
    </div>
    <p><span class="pill verdict-${esc(d.verdict)}">${esc(v.label)}</span></p>
    <p class="note">${esc(d.verdictNote)}</p>
    <p class="meta">Price checked ${esc(d.checked)} &middot; read at ${esc(d.source)}</p>
    <div class="card-actions">
      <a class="btn btn-store" href="${esc(d.url)}" target="_blank" rel="noopener">See it at ${esc(d.store)}</a>
      <a class="btn btn-detail" href="#/deal/${esc(d.id)}">Details</a>
    </div>
  </article>`;
}

function renderGrid() {
  const list = visibleDeals();
  els.grid.innerHTML = list.map(cardHtml).join('');
  els.empty.hidden = list.length !== 0;
  els.count.textContent =
    `${list.length} of ${DEALS.length} checked deals shown · ${CHECKED_LABEL} · ` +
    `${stores().length} stores, ${categories().length} categories`;
}

function renderDetail(id) {
  const d = DEALS.find((x) => x.id === id);
  if (!d) {
    renderHome();
    return;
  }
  const v = verdictOf(d);
  els.grid.hidden = true;
  els.empty.hidden = true;
  els.detail.hidden = false;
  els.detail.innerHTML = `<article class="detail-card">
    <a class="back-link" href="#/">&larr; All deals</a>
    <div class="card-top" style="margin-top:12px">
      <span class="store">${esc(d.store)}</span>
      <span class="off">${percentOff(d)}% off</span>
    </div>
    <h2 tabindex="-1">${esc(d.product)}</h2>
    <div class="prices">
      <span class="sale">${money(d.sale)}</span>
      <span class="usual">${money(d.usual)}</span>
      <span class="save">Save ${money(saved(d))}</span>
    </div>
    <p><span class="pill verdict-${esc(d.verdict)}">${esc(v.label)}</span></p>
    <p class="note">${esc(d.verdictNote)}</p>
    <dl class="detail-grid">
      <dt>Store</dt><dd>${esc(d.store)}</dd>
      <dt>Category</dt><dd>${esc(d.category)}</dd>
      <dt>Sale price</dt><dd>${money(d.sale)}</dd>
      <dt>Usual price</dt><dd>${money(d.usual)} (the comparison price the source showed)</dd>
      <dt>You save</dt><dd>${money(saved(d))} (${percentOff(d)}%)</dd>
      <dt>Price checked</dt><dd>${esc(d.checked)}</dd>
      <dt>Where read</dt><dd>${esc(d.source)}</dd>
    </dl>
    <div class="card-actions">
      <a class="btn btn-store" href="${esc(d.url)}" target="_blank" rel="noopener">See it at ${esc(d.store)}</a>
      <a class="btn btn-detail" href="#/">Back to all deals</a>
    </div>
  </article>`;
  window.scrollTo(0, 0);
  // Keep the tab title and keyboard/screen-reader focus in step with the
  // view: a hash change alone leaves focus on a link that may have just been
  // replaced, and the title would still describe the grid.
  document.title = `${d.product} - Honest Friday`;
  const heading = els.detail.querySelector('h2');
  if (heading) heading.focus({ preventScroll: true });
}

function renderHome() {
  els.detail.hidden = true;
  els.grid.hidden = false;
  document.title = 'Honest Friday - Black Friday deals, checked by hand';
  renderGrid();
}

function route() {
  const m = location.hash.match(/^#\/deal\/(.+)$/);
  if (!m) {
    renderHome();
    return;
  }
  // A hand-typed or mangled hash can hold a stray % that makes
  // decodeURIComponent throw; treat anything undecodable as "no such deal"
  // and land on the grid instead of dying with a blank page.
  let id = null;
  try {
    id = decodeURIComponent(m[1]);
  } catch {
    id = null;
  }
  if (id) renderDetail(id);
  else renderHome();
}

function render() {
  if (!els.detail.hidden) renderHome();
  else renderGrid();
}

// The empty state offers one-click recovery: clear every filter back to
// the defaults and sync the controls so what you see matches the state.
function resetFilters() {
  state.q = '';
  state.category = 'All';
  state.store = 'All stores';
  state.discount = 'any';
  state.sort = 'verdict';
  els.q.value = '';
  els.sort.value = 'verdict';
  buildControls();
  els.store.value = 'All stores';
  els.discount.value = 'any';
  render();
}

els.reset.addEventListener('click', resetFilters);
els.q.addEventListener('input', () => { state.q = els.q.value; render(); });
els.store.addEventListener('change', () => { state.store = els.store.value; render(); });
els.discount.addEventListener('change', () => { state.discount = els.discount.value; render(); });
els.sort.addEventListener('change', () => { state.sort = els.sort.value; render(); });
window.addEventListener('hashchange', route);

buildControls();
route();
