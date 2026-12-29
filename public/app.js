import { DINNERS, INGREDIENTS } from './data.js';
import { plate } from './plates.js';

// The single-file version opens from a folder, where a share link would lead nowhere.
const ONLINE = location.protocol !== 'file:';
const KEY = 'michelles-dinners-v1';
const AISLES = ['Produce', 'Meat & seafood', 'Dairy & eggs', 'Bakery', 'Freezer', 'Pantry'];
const STORES = [['wf', 'Whole Foods'], ['tj', "Trader Joe's"]];
const FILTERS = [['all', 'All'], ['pasta', 'Pasta'], ['chicken', 'Chicken'], ['beef', 'Beef'], ['shrimp', 'Shrimp']];
const byId = new Map(DINNERS.map((d) => [d.id, d]));
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const money = (n) => `$${n.toFixed(2)}`;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/* ---------- Saved state ---------- */

function load() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* first visit or storage off */ }
  const prices = {};
  for (const [id, p] of Object.entries(saved.prices || {})) {
    if (!INGREDIENTS[id]) continue;
    const ok = Object.fromEntries(STORES.map(([s]) => [s, p?.[s]]).filter(([, v]) => Number.isFinite(v) && v >= 0));
    if (Object.keys(ok).length) prices[id] = ok;
  }
  return {
    plan: (Array.isArray(saved.plan) ? saved.plan : []).filter((id) => byId.has(id)),
    stock: (Array.isArray(saved.stock) ? saved.stock : []).filter((id) => INGREDIENTS[id]),
    prices,
    budget: Number.isFinite(saved.budget) && saved.budget > 0 ? saved.budget : null,
  };
}

let state = load();
const ui = { view: 'dinners', filter: 'all', sort: 'mine', query: '', shared: null, editing: null, before: null };

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* the page still works, it just won't remember */ }
}

/* ---------- Sums ---------- */

const price = (id, store) => state.prices[id]?.[store] ?? INGREDIENTS[id][store][0];
const confidence = (id, store) => (state.prices[id]?.[store] !== undefined ? 'yours' : INGREDIENTS[id][store][2]);
const inStock = (id) => state.stock.includes(id);
const toBuy = (ids) => ids.filter((id) => !inStock(id));
const total = (ids, store) => ids.reduce((sum, id) => sum + price(id, store), 0);
const cheapest = (ids) => ids.reduce((sum, id) => sum + Math.min(price(id, 'wf'), price(id, 'tj')), 0);
const planItems = () => [...new Set(state.plan.flatMap((id) => byId.get(id).items))];
const dinnersUsing = (id) => state.plan.filter((d) => byId.get(d).items.includes(id));

// What a dinner would add to the list: skips food at home and anything a picked dinner already covers.
function adds(dinner) {
  const buy = toBuy(dinner.items);
  if (state.plan.includes(dinner.id)) return { buy, shared: 0 };
  const listed = new Set(planItems());
  const extra = buy.filter((id) => !listed.has(id));
  return { buy: extra, shared: buy.length - extra.length };
}

/* ---------- Dinners ---------- */

function drawGrid() {
  $('#grid').innerHTML = DINNERS.map((d) => `
    <button type="button" class="card" data-dinner="${d.id}" aria-pressed="false">
      <span class="cloth c${d.id % 4}"><span class="plate">${plate(d.id)}</span><span class="tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span></span>
      <span class="card-body">
        <span class="card-name">${esc(d.name)}</span>
        <span class="card-items">${d.items.map((i) => esc(INGREDIENTS[i].name.replace(/^(?!Mexican|Asian)[A-Z](?=[a-z])/, (c) => c.toLowerCase()))).join(', ')}</span>
        <span class="card-shared"></span>
        <span class="card-cost"></span>
      </span>
    </button>`).join('');
  $('#filters').innerHTML = FILTERS.map(([id, label]) => `<button type="button" class="chip" data-filter="${id}">${label}</button>`).join('');
}

function arrange() {
  const q = ui.query.trim().toLowerCase();
  const rank = {
    mine: (d) => d.id,
    cost: (d) => cheapest(adds(d).buy),
    few: (d) => adds(d).buy.length,
  }[ui.sort];
  const order = [...DINNERS].sort((a, b) => rank(a) - rank(b) || a.id - b.id);
  let shown = 0;
  for (const d of order) {
    const el = $(`[data-dinner="${d.id}"]`);
    const text = `${d.name} ${d.items.map((i) => INGREDIENTS[i].name).join(' ')}`.toLowerCase();
    const ok = (ui.filter === 'all' || d.tags.includes(ui.filter)) && text.includes(q);
    el.hidden = !ok;
    shown += ok;
    $('#grid').append(el);
  }
  $('#none').hidden = shown > 0;
  document.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.filter === ui.filter));
}

function drawCards() {
  for (const d of DINNERS) {
    const el = $(`[data-dinner="${d.id}"]`);
    const picked = state.plan.includes(d.id);
    const { buy, shared } = adds(d);
    const plus = shared ? '+' : '';
    el.setAttribute('aria-pressed', picked);
    $('.card-shared', el).textContent = shared ? `${shared} already on your list` : '';
    $('.card-cost', el).innerHTML = buy.length
      ? STORES.map(([s, name]) => `<span><span class="k">${name}</span> ${plus}${money(total(buy, s))}</span>`).join('')
      : `<span class="all-home">${shared ? 'Nothing more to buy' : 'You have everything'}</span>`;
  }
}

/* ---------- Shopping list ---------- */

const HINT = { estimate: 'estimate', placeholder: 'placeholder', older: 'older price' };

function priceCell(id, store, low) {
  const c = confidence(id, store);
  const unsure = HINT[c];
  return `<span class="p${low ? ' low' : ''}">${unsure ? `<span class="approx" title="${unsure}"><span class="sr">about </span><span aria-hidden="true">~</span></span>` : ''}${money(price(id, store))}</span>`;
}

function row(id) {
  const item = INGREDIENTS[id];
  const have = inStock(id);
  const uses = dinnersUsing(id).map((d) => byId.get(d).name);
  const [w, t] = [price(id, 'wf'), price(id, 'tj')];
  return `<li class="row${have ? ' have' : ''}">
    <label><input type="checkbox" data-need="${id}" ${have ? '' : 'checked'}><span class="box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
      <span class="row-text"><span class="row-name">${esc(item.name)}</span><span class="row-for">${have ? 'Already at home' : esc(uses.join(', '))}</span>${!have && uses.length > 1 ? `<span class="covers">1 covers ${uses.length} dinners</span>` : ''}</span></label>
    <button type="button" class="prices" data-edit="${id}" aria-label="Change prices for ${esc(item.name)}. Whole Foods ${money(w)}, Trader Joe's ${money(t)}">${priceCell(id, 'wf', w < t)}${priceCell(id, 'tj', t < w)}</button>
  </li>`;
}

function budgetNote(sum) {
  if (!state.budget) return '';
  const left = state.budget - sum;
  return `<span class="meter${left < 0 ? ' over' : ''}"><i style="width:${Math.min(100, (sum / state.budget) * 100)}%"></i></span><span class="left${left < 0 ? ' over' : ''}">${money(Math.abs(left))} ${left < 0 ? 'over' : 'left'}</span>`;
}

function drawList() {
  const items = planItems();
  const buy = toBuy(items);
  const el = $('#list');
  if (!state.plan.length) {
    el.innerHTML = `<div class="empty"><div class="empty-plate" aria-hidden="true"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="60" class="e1"/><circle cx="100" cy="100" r="44" class="e2"/><path d="M22 62v26q0 8 7 8t7-8V62M29 62v76M172 138V62q-13 8-13 34h13" class="e3"/></svg></div>
      <h2 id="h-list">Your list starts with a dinner</h2><p>Pick a few and the ingredients show up here, combined and priced at both stores.</p>
      <button type="button" class="btn solid only-small" data-go="dinners">Choose dinners</button></div>`;
    return;
  }
  const sums = STORES.map(([s]) => total(buy, s));
  const mix = cheapest(buy);
  const saving = Math.min(...sums) - mix;
  const shared = buy.filter((id) => dinnersUsing(id).length > 1);
  const low = sums[0] < sums[1] ? 0 : 1;
  const skipped = shared.reduce((sum, id) => sum + price(id, STORES[low][0]) * (dinnersUsing(id).length - 1), 0);
  const unsure = buy.some((id) => STORES.some(([s]) => HINT[confidence(id, s)]));
  el.innerHTML = `
    <div class="list-head">
      <h2 id="h-list">Shopping list</h2>
      <p>${plural(state.plan.length, 'dinner')}, ${plural(buy.length, 'thing')} to buy</p>
    </div>
    <ul class="week" aria-label="Dinners this week">${state.plan.map((id) => `<li><button type="button" data-remove="${id}" aria-label="Remove ${esc(byId.get(id).name)}" title="Remove ${esc(byId.get(id).name)}">${plate(id)}<span class="x" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg></span></button></li>`).join('')}</ul>
    <div class="totals">${STORES.map(([s, name], i) => `
      <div class="total ${s}${sums[i] < sums[1 - i] ? ' best' : ''}"><span class="t-name">${name}</span><strong>${money(sums[i])}</strong>${budgetNote(sums[i])}</div>`).join('')}
    </div>
    ${shared.length ? `<p class="skipped"><b>${plural(shared.length, 'shared ingredient')}</b> listed once, so you skip ${money(skipped)} of repeats at ${STORES[low][1]}.</p>` : ''}
    <div class="money-row">
      ${saving >= 0.01 ? `<p>Buy each item where it costs less: <b>${money(mix)}</b></p>` : '<p></p>'}
      <label class="budget"><span>Budget</span><span class="money-in">$<input id="budget" type="text" inputmode="decimal" placeholder="none" value="${state.budget ?? ''}" aria-label="Weekly budget in dollars"></span></label>
    </div>
    <div class="cols" aria-hidden="true"><span>Untick what you have</span><span class="heads"><span>Whole Foods</span><span>Trader Joe's</span></span></div>
    ${AISLES.map((a) => {
      const ids = items.filter((id) => INGREDIENTS[id].aisle === a);
      return ids.length ? `<h3>${esc(a)}</h3><ul class="rows">${ids.map(row).join('')}</ul>` : '';
    }).join('')}
    <p class="note">${unsure ? '~ marks a price that is estimated or out of date. ' : ''}Tap any price to change it. Prices are for a full package, and sizes differ between stores.</p>
    <div class="list-actions">
      <button type="button" class="btn solid" id="copy">Copy list</button>
      ${ONLINE ? '<button type="button" class="btn" id="share">Share dinners</button>' : '<button type="button" class="btn" id="print">Print list</button>'}
      <button type="button" class="btn quiet" id="new-week">Start a new week</button>
    </div>`;
}

function drawSummary() {
  const buy = toBuy(planItems());
  const bar = $('#summary');
  bar.hidden = !state.plan.length;
  bar.innerHTML = `<span>${plural(state.plan.length, 'dinner')}</span><span class="s-sum">${money(Math.min(...STORES.map(([s]) => total(buy, s))))} at ${total(buy, 'tj') <= total(buy, 'wf') ? "Trader Joe's" : 'Whole Foods'}</span><span class="s-go">See list</span>`;
  $('#tab-count').hidden = !buy.length || !state.plan.length;
  $('#tab-count').textContent = buy.length;
}

/* ---------- Kitchen ---------- */

function drawStock() {
  const all = Object.keys(INGREDIENTS);
  $('#stock-count').innerHTML = `<b>${state.stock.length}</b> of ${all.length} at home`;
  $('#stock').innerHTML = AISLES.map((a) => `<div class="aisle"><h2>${esc(a)}</h2><div class="stock-chips">${all
    .filter((id) => INGREDIENTS[id].aisle === a)
    .sort((x, y) => INGREDIENTS[x].name.localeCompare(INGREDIENTS[y].name))
    .map((id) => `<button type="button" class="stock-chip" data-stock="${id}" aria-pressed="${inStock(id)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="plus" d="M12 6v12M6 12h12"/><path class="done" d="M5 12.5l4.5 4.5L19 7.5"/></svg>${esc(INGREDIENTS[id].name)}</button>`).join('')}</div></div>`).join('');
}

/* ---------- Drawing it all ---------- */

function focusKey() {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  if (el.id) return `#${el.id}`;
  for (const k of ['need', 'edit', 'stock', 'remove']) if (el.dataset?.[k]) return `[data-${k}="${el.dataset[k]}"]`;
  return null;
}

function draw() {
  const key = focusKey();
  drawCards();
  drawList();
  drawSummary();
  drawStock();
  if (key) $(key)?.focus({ preventScroll: true });
}

function commit(change) {
  change();
  save();
  draw();
}

function go(view) {
  ui.view = view;
  document.body.dataset.view = view;
  document.querySelectorAll('.tabs [data-go]').forEach((b) => {
    if (b.dataset.go === view) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  window.scrollTo({ top: 0 });
}

let toastTimer;
function toast(text, undo) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(text)}</span>${undo ? '<button type="button">Undo</button>' : ''}`;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), undo ? 7000 : 3000);
  if (undo) $('button', el).onclick = () => { commit(undo); el.classList.remove('on'); };
}

/* ---------- Actions ---------- */

const toggle = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

function listText() {
  const buy = toBuy(planItems());
  const lines = [`Dinners: ${state.plan.map((id) => byId.get(id).name).join('; ')}`];
  for (const a of AISLES) {
    const ids = buy.filter((id) => INGREDIENTS[id].aisle === a);
    if (ids.length) lines.push('', a, ...ids.map((id) => `- ${INGREDIENTS[id].name}`));
  }
  lines.push('', ...STORES.map(([s, n]) => `${n}: about ${money(total(buy, s))}`));
  return lines.join('\n');
}

async function copy(text, done) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    toast("Couldn't copy. Check that this browser allows copying.");
  }
}

async function sharePlan() {
  const url = `${location.origin}${location.pathname}#dinners=${state.plan.join(',')}`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ title: "This week's dinners", url }); } catch { /* closed the share sheet */ }
  } else copy(url, 'Link copied. It opens with these dinners picked.');
}

function newWeek() {
  const before = structuredClone(state);
  commit(() => {
    state.plan = [];
    state.stock = state.stock.filter((id) => !INGREDIENTS[id].fresh);
  });
  go('dinners');
  toast('New week started. Fresh food is cleared, staples stay in the kitchen.', () => { state = before; });
}

/* ---------- Surprise me ---------- */

const TRIOS = DINNERS.flatMap((a, i) => DINNERS.slice(i + 1).flatMap((b, j) => DINNERS.slice(i + j + 2).map((c) => [a.id, b.id, c.id])));

// What a set of dinners costs at whichever single store is cheaper, after stock and shared ingredients.
function costOf(ids) {
  const buy = toBuy([...new Set(ids.flatMap((id) => byId.get(id).items))]);
  const [wf, tj] = STORES.map(([s]) => Math.round(total(buy, s) * 100) / 100);
  return tj <= wf ? { sum: tj, store: STORES[1][1] } : { sum: wf, store: STORES[0][1] };
}

function pickTrio(limit) {
  const now = [...state.plan].sort((a, b) => a - b).join();
  const fits = TRIOS.filter((ids) => limit === null || costOf(ids).sum <= limit);
  const fresh = fits.filter((ids) => ids.join() !== now);
  const from = fresh.length ? fresh : fits;
  return from.length ? from[Math.floor(Math.random() * from.length)] : null;
}

function openSurprise() {
  ui.before = structuredClone(state);
  $('#surprise-form').hidden = false;
  $('#surprise-result').hidden = true;
  $('#sd-bad').hidden = true;
  $('#sd-budget').value = state.budget ?? 60;
  $(`#surprise-form [value=${state.budget ? 'budget' : 'none'}]`).checked = true;
  $('#surprise-dialog').showModal();
}

function surprise() {
  const bad = (text) => { $('#sd-bad').textContent = text; $('#sd-bad').hidden = false; $('#sd-budget').focus(); };
  const limit = $('#sd-use').checked ? parseMoney($('#sd-budget').value) : null;
  if ($('#sd-use').checked && !limit) return bad('Enter a budget such as 60.');
  const trio = pickTrio(limit);
  if (!trio) return bad(`The cheapest 3 dinners come to ${money(Math.min(...TRIOS.map((ids) => costOf(ids).sum)))}. Try a higher budget.`);
  commit(() => {
    state.plan = trio;
    if (limit) state.budget = limit;
  });
  const { sum, store } = costOf(trio);
  $('#surprise-form').hidden = true;
  $('#surprise-result').hidden = false;
  $('#surprise-result').innerHTML = `
    <h2 tabindex="-1">Here are your 3 dinners</h2>
    <ul class="trio">${trio.map((id) => `<li>${plate(id)}<span>${esc(byId.get(id).name)}</span></li>`).join('')}</ul>
    <p class="trio-sum"><strong>${money(sum)}</strong> at ${store}${limit ? `<span>${money(limit - sum)} under your budget</span>` : ''}</p>
    <div class="pd-actions">
      ${ui.before.plan.length ? '<button type="button" class="btn quiet" id="sd-back">Restore my old picks</button>' : ''}
      <button type="button" class="btn" id="sd-again">Pick again</button>
      <button type="button" class="btn solid" id="sd-keep">Keep these</button>
    </div>`;
  $('#surprise-result h2').focus();
}

/* ---------- Price editor ---------- */

const WHY = {
  listed: 'Published online, not confirmed at your store.',
  older: 'From an older or undated price list.',
  estimate: 'A rough guess. No published price found.',
  placeholder: 'No price found, so this is a $5 placeholder.',
  yours: 'Your price.',
};

function openPrice(id) {
  ui.editing = id;
  $('#pd-title').textContent = INGREDIENTS[id].name;
  $('#pd-fields').innerHTML = STORES.map(([s, name]) => {
    const pack = INGREDIENTS[id][s][1];
    return `<div class="field"><label for="pd-${s}">${name}</label><span class="money-in">$<input id="pd-${s}" type="text" inputmode="decimal" value="${price(id, s).toFixed(2)}" autocomplete="off"></span><p>${pack ? `${esc(pack)}. ` : ''}${WHY[confidence(id, s)]}</p><p class="bad" id="pd-${s}-bad" hidden>Enter a price such as 3.99.</p></div>`;
  }).join('');
  $('#pd-reset').hidden = !state.prices[id];
  $('#price-dialog').showModal();
  $('#pd-wf').select();
}

const parseMoney = (v) => {
  const t = v.replace(/[$,\s]/g, '');
  return /^(\d+\.?\d*|\.\d+)$/.test(t) && Number(t) < 10000 ? Math.round(Number(t) * 100) / 100 : null;
};

function savePrice(e) {
  e.preventDefault();
  const id = ui.editing;
  const values = STORES.map(([s]) => [s, parseMoney($(`#pd-${s}`).value)]);
  values.forEach(([s, v]) => { $(`#pd-${s}-bad`).hidden = v !== null; });
  const bad = values.find(([, v]) => v === null);
  if (bad) return $(`#pd-${bad[0]}`).focus();
  $('#price-dialog').close();
  commit(() => {
    const mine = { ...state.prices[id] };
    for (const [s, v] of values) if (v !== price(id, s)) mine[s] = v;
    if (Object.keys(mine).length) state.prices[id] = mine;
  });
}

/* ---------- Shared links ---------- */

function readLink() {
  const m = location.hash.match(/^#dinners=([\d,]+)$/);
  if (!m) return;
  const ids = [...new Set(m[1].split(',').map(Number))].filter((id) => byId.has(id));
  history.replaceState(null, '', location.pathname);
  if (!ids.length || ids.join() === state.plan.join()) return;
  if (!state.plan.length) {
    commit(() => { state.plan = ids; });
    return toast(`${plural(ids.length, 'dinner')} added from the link.`);
  }
  ui.shared = ids;
  $('#shared').hidden = false;
  $('#shared').innerHTML = `<p>This link has ${plural(ids.length, 'dinner')}: ${ids.map((id) => esc(byId.get(id).name)).join(', ')}.</p><button type="button" class="btn solid" data-shared="use">Use these</button><button type="button" class="btn quiet" data-shared="keep">Keep mine</button>`;
}

/* ---------- Events ---------- */

document.addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  const d = t.dataset;
  if (d.go) go(d.go);
  else if (d.dinner) commit(() => { state.plan = toggle(state.plan, Number(d.dinner)); });
  else if (d.filter) { ui.filter = d.filter; arrange(); }
  else if (d.stock) commit(() => { state.stock = toggle(state.stock, d.stock); });
  else if (d.edit) openPrice(d.edit);
  else if (d.remove) {
    const before = state.plan;
    commit(() => { state.plan = state.plan.filter((id) => id !== Number(d.remove)); });
    toast(`${byId.get(Number(d.remove)).name} removed.`, () => { state.plan = before; });
  } else if (d.shared) {
    if (d.shared === 'use') commit(() => { state.plan = ui.shared; });
    $('#shared').hidden = true;
  } else if (t.id === 'summary') go('list');
  else if (t.id === 'surprise') openSurprise();
  else if (t.id === 'sd-again') surprise();
  else if (t.id === 'sd-keep' || t.id === 'sd-cancel') $('#surprise-dialog').close();
  else if (t.id === 'sd-back') { $('#surprise-dialog').close(); commit(() => { state = ui.before; }); }
  else if (t.id === 'copy') copy(listText(), 'List copied.');
  else if (t.id === 'share') sharePlan();
  else if (t.id === 'print') window.print();
  else if (t.id === 'new-week') newWeek();
  else if (t.id === 'clear-search') { ui.query = ''; ui.filter = 'all'; $('#search').value = ''; arrange(); }
  else if (t.id === 'pd-cancel') $('#price-dialog').close();
  else if (t.id === 'pd-reset') { $('#price-dialog').close(); commit(() => { delete state.prices[ui.editing]; }); }
});

document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.need) commit(() => { state.stock = toggle(state.stock, t.dataset.need); });
  else if (t.id === 'budget') {
    const v = parseMoney(t.value);
    if (t.value.trim() && v === null) { t.value = state.budget ?? ''; return toast('Enter a budget such as 120.'); }
    commit(() => { state.budget = v || null; });
  } else if (t.id === 'sort') { ui.sort = t.value; arrange(); }
});

$('#search').addEventListener('input', (e) => { ui.query = e.target.value; arrange(); });
$('#price-form').addEventListener('submit', savePrice);
$('#surprise-form').addEventListener('submit', (e) => { e.preventDefault(); surprise(); });
$('#sd-budget').addEventListener('focus', () => { $('#sd-use').checked = true; });
document.querySelectorAll('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));
addEventListener('storage', (e) => { if (e.key === KEY) { state = load(); draw(); } });
addEventListener('hashchange', readLink);

drawGrid();
arrange();
draw();
go('dinners');
readLink();
