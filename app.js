'use strict';

const el = id => document.getElementById(id);
const STORAGE_KEY = 'pt-imt-buy.state.v1';
const STORAGE_KEY_V2 = 'pt-imt-buy.state.v2';
const LANG_KEY = 'pt-imt-buy.language';

const DEFAULTS = Object.freeze({
  taxYear: '2026',
  territory: 'continente',
  buyerRegime: 'jovem',
  priceCents: 30000000, // €300,000.00
  vptCents: 0,
  jovemShare: 100
});

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const toastUndo = el('toastUndo');
const priceInput = el('priceInput');
const vptInput = el('vptInput');
const workspace = document.querySelector('.workspace');

let toastTimer = 0;
let undoSnapshot = null;
let state = { ...DEFAULTS };
let lastResult = null;
let preserveExistingV2 = false;

el('version').textContent = RELEASE;

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}

language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) {
  language.add(new Option(text.name, code));
}

function activeLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function activeMessages() {
  return messages[activeLang()] || messages.en;
}

function hideToast() {
  clearTimeout(toastTimer);
  if (!toast) return;
  toast.classList.remove('show');
  if (toastUndo) toastUndo.hidden = true;
  undoSnapshot = null;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.undoState && toastUndo) {
    undoSnapshot = { ...options.undoState };
    toastUndo.hidden = false;
  } else if (toastUndo) {
    undoSnapshot = null;
    toastUndo.hidden = true;
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, options.durationMs ?? 2400);
}

if (toastUndo) {
  toastUndo.onclick = () => {
    if (!undoSnapshot) return;
    const restored = { ...undoSnapshot };
    hideToast();
    applyState(restored, { syncInputs: true, save: true });
    showToast(activeMessages().restored);
  };
}

function formatEur(cents, alwaysDecimals = true) {
  const eur = (Number(cents) || 0) / 100;
  const code = activeLang();
  const locale = code === 'pt' ? 'pt-PT' : 'en-IE';
  const showDecimals = alwaysDecimals || Math.abs(cents % 100) !== 0;
  return eur.toLocaleString(locale, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0
  });
}

function formatEurCompact(cents) {
  return formatEur(cents, (Number(cents) || 0) % 100 !== 0);
}

function formatInputEur(cents) {
  if (!cents || cents <= 0) return '';
  const eur = cents / 100;
  const hasCents = cents % 100 !== 0;
  return eur.toLocaleString(activeLang() === 'pt' ? 'pt-PT' : 'en-US', {
    useGrouping: false,
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0
  });
}

const { parsePriceToCents } = window.PtImtCalc;

function amountsValid() {
  return state.priceCents > 0 && state.vptCents !== null;
}

function formatRateBps(bps) {
  const pct = (Number(bps) || 0) / 100;
  return Number.isInteger(pct) ? `${pct}%` : `${pct.toFixed(1).replace(/\.0$/, '')}%`;
}

function formatPct(pct) {
  const val = Number(pct) || 0;
  return `${val.toFixed(2)}%`;
}

function sanitizeState(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULTS };
  const next = window.PtImtCalc.normalizeInput(raw);
  for (const key of ['priceCents', 'vptCents']) {
    if (Object.hasOwn(raw, key) && (!Number.isInteger(raw[key]) || raw[key] < 0 ||
        raw[key] > window.PtImtCalc.MAX_PRICE_CENTS)) next[key] = null;
  }
  return next;
}

const storageAdapter = {
  getItem: k => { try { return localStorage.getItem(k); } catch { return null; } },
  setItem: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  removeItem: k => { try { localStorage.removeItem(k); } catch {} }
};

function saveState() {
  try {
    const v2 = window.PtImtCalc.transformV1ToV2(state);
    if (!preserveExistingV2) {
      localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(v2));
    }
    const proj = window.PtImtCalc.projectV2ToV1(v2);
    if (proj.lossless && proj.v1State) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(proj.v1State));
    }
  } catch {}
}

function loadInitialState() {
  const hash = location.hash ? location.hash.slice(1) : '';
  if (hash) {
    const p = new URLSearchParams(hash);
    if (p.has('price') || p.has('year') || p.has('regime') || p.has('terr')) {
      return sanitizeState({
        taxYear: p.get('year') || DEFAULTS.taxYear,
        territory: p.get('terr') || DEFAULTS.territory,
        buyerRegime: p.get('regime') || DEFAULTS.buyerRegime,
        priceCents: p.has('price') ? parsePriceToCents(p.get('price')) : DEFAULTS.priceCents,
        vptCents: p.has('vpt') ? parsePriceToCents(p.get('vpt')) : 0,
        jovemShare: p.get('share') === '50' ? 50 : 100
      });
    }
  }
  try {
    const mig = window.PtImtCalc.migratePtImtState(storageAdapter);
    if (['corrupt-v2-preserved', 'invalid-v2-preserved', 'unsupported-future-schema-preserved'].includes(mig.status)) {
      preserveExistingV2 = true;
    }
    if (mig.state) return sanitizeState(mig.state);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return sanitizeState(JSON.parse(raw));
  } catch {}
  return { ...DEFAULTS };
}

function buildShareUrl() {
  const base = location.protocol === 'file:'
    ? 'https://peterkuo.github.io/pt-imt-buy/'
    : location.origin + location.pathname;
  const p = new URLSearchParams({
    year: state.taxYear,
    terr: state.territory,
    regime: state.buyerRegime,
    price: String(state.priceCents / 100)
  });
  if (state.vptCents > 0) p.set('vpt', String(state.vptCents / 100));
  if (state.buyerRegime === 'jovem' && state.jovemShare === 50) p.set('share', '50');
  return `${base}#${p.toString()}`;
}

function syncControls() {
  for (const btn of document.querySelectorAll('#yearGroup .seg-btn')) {
    btn.setAttribute('aria-checked', String(btn.dataset.year === state.taxYear));
  }
  for (const btn of document.querySelectorAll('#territoryGroup .seg-btn')) {
    btn.setAttribute('aria-checked', String(btn.dataset.territory === state.territory));
  }
  for (const btn of document.querySelectorAll('#regimeGroup .seg-btn')) {
    btn.setAttribute('aria-checked', String(btn.dataset.regime === state.buyerRegime));
  }
  for (const btn of document.querySelectorAll('.preset-row .chip-btn')) {
    const presetCents = Number(btn.dataset.price) * 100;
    btn.classList.toggle('is-active', presetCents === state.priceCents);
  }
  const halfBtn = el('halfShareToggle');
  const halfState = el('halfShareState');
  const isHalf = state.jovemShare === 50;
  const t = activeMessages();
  if (halfBtn) {
    halfBtn.disabled = state.buyerRegime !== 'jovem';
    halfBtn.setAttribute('aria-checked', String(isHalf && state.buyerRegime === 'jovem'));
  }
  if (halfState) {
    halfState.textContent = isHalf && state.buyerRegime === 'jovem' ? t.switchOn : t.switchOff;
  }
}

function renderResult() {
  const t = activeMessages();
  const invalid = !amountsValid();
  priceInput.setAttribute('aria-invalid', String(!state.priceCents));
  vptInput.setAttribute('aria-invalid', String(state.vptCents === null));
  if (state.vptCents === null) el('advancedOptions').open = true;
  for (const id of ['copySummary', 'share', 'printBtn', 'csvBtn']) el(id).disabled = invalid;
  el('lawReviewBanner').hidden = !window.PtImtCalc.isLawReviewDue();
  el('amountError').hidden = !invalid;
  if (invalid) {
    lastResult = null;
    for (const id of ['totalTaxOutput', 'imtValue', 'isValue', 'totalWithTaxValue',
      'effectiveRate', 'marginalRate', 'cmpJovemVal', 'cmpHppVal', 'cmpSecVal']) el(id).textContent = '—';
    el('statusBadge').className = 'status-badge';
    el('statusBadge').textContent = '—';
    el('savingsBadge').hidden = true;
    el('savingsBadge').textContent = '';
    el('notices').replaceChildren();
    el('breakdownBody').replaceChildren();
    return;
  }
  const res = window.PtImtCalc.calculatePtPropertyTax(state);
  lastResult = res;

  // Status badge
  const badge = el('statusBadge');
  badge.className = 'status-badge';
  if (state.buyerRegime === 'jovem') {
    if (res.jovemStatus === 'exempt') {
      badge.classList.add('is-exempt');
      badge.textContent = t.statusExempt;
    } else if (res.jovemStatus === 'partial') {
      badge.classList.add('is-partial');
      badge.textContent = t.statusPartial;
    } else {
      badge.classList.add('is-lost');
      badge.textContent = t.statusLost;
    }
  } else if (state.buyerRegime === 'hpp') {
    badge.classList.add('is-std');
    badge.textContent = t.statusHpp;
  } else {
    badge.classList.add('is-std');
    badge.textContent = t.statusSecondary;
  }

  el('totalTaxOutput').textContent = formatEur(res.totalTaxCents);
  el('imtValue').textContent = formatEur(res.imtCents);
  el('isValue').textContent = formatEur(res.isCents);
  el('totalWithTaxValue').textContent = formatEur(res.totalOutlayCents);
  el('effectiveRate').textContent = formatPct(res.effectiveRatePct);
  el('marginalRate').textContent = formatRateBps(res.marginalBps);

  const sav = el('savingsBadge');
  if (state.buyerRegime === 'jovem' && res.savingsVsHppCents > 0) {
    sav.hidden = false;
    sav.classList.remove('is-extra');
    sav.textContent = t.savingsBadge.replace('{amount}', formatEur(res.savingsVsHppCents));
  } else if (state.buyerRegime === 'secondary' && res.totalTaxCents > res.comparison.hpp.totalTaxCents) {
    const extra = res.totalTaxCents - res.comparison.hpp.totalTaxCents;
    sav.hidden = false;
    sav.classList.add('is-extra');
    sav.textContent = t.extraVsHpp.replace('{amount}', formatEur(extra));
  } else {
    sav.hidden = true;
  }

  // Contextual notices
  const noticesEl = el('notices');
  noticesEl.textContent = '';
  const capStr = formatEurCompact(res.jovemFullCapCents);
  const partialCapStr = formatEurCompact(res.jovemPartialCapCents);
  const noticeSpecs = [];
  if (res.notices.includes('vpt_override')) {
    noticeSpecs.push({ cls: 'is-warn', text: t.noticeVpt.replace('{vpt}', formatEurCompact(state.vptCents)) });
  }
  if (res.notices.includes('jovem_full_exempt')) {
    noticeSpecs.push({ cls: '', text: t.noticeExempt.replaceAll('{cap}', capStr).replaceAll('{year}', state.taxYear) });
  }
  if (res.notices.includes('jovem_partial_exempt')) {
    noticeSpecs.push({ cls: 'is-warn', text: t.noticePartial.replaceAll('{cap}', capStr) });
  }
  if (res.notices.includes('jovem_lost_cap')) {
    noticeSpecs.push({ cls: 'is-danger', text: t.noticeLost.replaceAll('{cap}', partialCapStr) });
  }
  if (res.notices.includes('jovem_half_share')) {
    noticeSpecs.push({ cls: '', text: t.noticeHalf });
  }
  for (const item of noticeSpecs) {
    const div = document.createElement('div');
    div.className = 'notice-item' + (item.cls ? ' ' + item.cls : '');
    div.textContent = item.text;
    noticesEl.append(div);
  }

  // Breakdown table
  const tbody = el('breakdownBody');
  tbody.textContent = '';
  const addRow = (label, sliceText, rateText, taxText, rowClass = '') => {
    const tr = document.createElement('tr');
    if (rowClass) tr.className = rowClass;
    const td1 = document.createElement('td');
    td1.textContent = label;
    const td2 = document.createElement('td');
    td2.className = 'num';
    td2.dir = 'ltr';
    td2.textContent = sliceText;
    const td3 = document.createElement('td');
    td3.className = 'num';
    td3.dir = 'ltr';
    td3.textContent = rateText;
    const td4 = document.createElement('td');
    td4.className = 'num';
    td4.dir = 'ltr';
    td4.textContent = taxText;
    tr.append(td1, td2, td3, td4);
    tbody.append(tr);
  };

  for (const row of res.rows) {
    let label;
    if (row.kind === 'exempt') {
      label = t.rowExempt.replaceAll('{cap}', capStr);
    } else if (row.kind === 'flat') {
      label = t.rowFlat;
    } else if (row.kind === 'cobuyer_hpp') {
      label = t.rowCobuyerHpp;
    } else {
      const fromStr = formatEurCompact(row.fromCents);
      const toStr = row.toCents === Infinity ? '+' : formatEurCompact(row.toCents);
      label = row.toCents === Infinity ? `> ${fromStr}` : `${fromStr} – ${toStr}`;
    }
    const isMuted = row.taxableCents === 0 && row.kind === 'band';
    addRow(
      label,
      formatEur(row.taxableCents),
      formatRateBps(row.rateBps),
      formatEur(row.taxCents),
      isMuted ? 'is-muted' : ''
    );
  }

  addRow(t.rowImtSubtotal, '—', formatPct(res.imtEffectivePct), formatEur(res.imtCents), 'is-subtotal');

  const isLabel = state.buyerRegime === 'jovem' && res.jovemStatus === 'exempt' && state.jovemShare === 100
    ? t.rowIsExempt
    : state.buyerRegime === 'jovem' && res.jovemStatus === 'partial' && state.jovemShare === 100
      ? t.rowIsExcess.replaceAll('{cap}', capStr)
      : t.rowIsRow;
  addRow(isLabel, formatEur(res.isTaxableBaseCents), '0.8%', formatEur(res.isCents));
  addRow(t.rowGrandTotal, formatEur(res.taxableBaseCents), formatPct(res.effectiveRatePct), formatEur(res.totalTaxCents), 'is-total');

  // Comparison cards
  el('cmpJovemVal').textContent = formatEur(res.comparison.jovem.totalTaxCents);
  el('cmpHppVal').textContent = formatEur(res.comparison.hpp.totalTaxCents);
  el('cmpSecVal').textContent = formatEur(res.comparison.secondary.totalTaxCents);
  for (const cell of document.querySelectorAll('.cmp-cell')) {
    cell.classList.toggle('is-current', cell.dataset.cmp === state.buyerRegime);
  }
}

function applyState(nextState, { syncInputs = false, save = true } = {}) {
  state = sanitizeState(nextState);
  if (syncInputs && state.priceCents !== null) priceInput.value = formatInputEur(state.priceCents);
  if (syncInputs && state.vptCents !== null) vptInput.value = formatInputEur(state.vptCents);
  if (save) saveState();
  syncControls();
  renderResult();
}

function translate() {
  const code = activeLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    el(id).setAttribute('aria-label', t[id]);
  }
  el('clearPrice').setAttribute('aria-label', t.clearPrice);
  for (const node of document.querySelectorAll('[data-text]')) {
    if (t[node.dataset.text] !== undefined) node.textContent = t[node.dataset.text];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'pt-imt-buy', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  syncControls();
  renderResult();
}

function buildSummaryText(includeUrl = false) {
  const t = activeMessages();
  const res = lastResult || window.PtImtCalc.calculatePtPropertyTax(state);
  const terrLabel = state.territory === 'ilhas' ? t.terrIlhas : t.terrContinente;
  const regimeLabel = state.buyerRegime === 'jovem'
    ? t.regJovem
    : state.buyerRegime === 'hpp' ? t.regHpp : t.regSecondary;
  const body = t.shareTemplate
    .replace('{year}', state.taxYear)
    .replace('{terr}', terrLabel)
    .replace('{regime}', regimeLabel)
    .replace('{base}', formatEur(res.taxableBaseCents))
    .replace('{imt}', formatEur(res.imtCents))
    .replace('{is}', formatEur(res.isCents))
    .replace('{total}', formatEur(res.totalTaxCents));
  return includeUrl ? `${body}\n${buildShareUrl()}` : body;
}

async function copyTextWithFallback(text, okMsg) {
  const t = activeMessages();
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg);
      return;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? okMsg : t.shareFailed);
  } catch {
    showToast(t.shareFailed);
  }
}

function csvCell(val) {
  const str = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? "'" + str : str;
  return `"${safe.replaceAll('"', '""')}"`;
}

function exportCsv() {
  const t = activeMessages();
  const res = lastResult || window.PtImtCalc.calculatePtPropertyTax(state);
  const lines = [
    [t.colBand, t.colSlice, t.colRate, t.colTax].map(csvCell).join(',')
  ];
  for (const tr of el('breakdownBody').querySelectorAll('tr')) {
    const cells = [...tr.children].map(td => csvCell(td.textContent));
    lines.push(cells.join(','));
  }
  const csv = '\uFEFF' + lines.join('\r\n') + '\r\n';
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.setAttribute('download', `pt-imt-${state.taxYear}-${state.buyerRegime}.csv`);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(t.csvExported);
}

// Event bindings
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(LANG_KEY, choice);
    else localStorage.removeItem(LANG_KEY);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => {
  if (!choice) translate();
});

el('help').onclick = () => dialog.showModal();

for (const tabBtn of document.querySelectorAll('.tabs [role="tab"]')) {
  tabBtn.onclick = () => {
    const tab = tabBtn.dataset.tab;
    workspace.dataset.activeTab = tab;
    for (const btn of document.querySelectorAll('.tabs [role="tab"]')) {
      btn.setAttribute('aria-selected', String(btn === tabBtn));
    }
  };
}

for (const btn of document.querySelectorAll('#yearGroup .seg-btn')) {
  btn.onclick = () => applyState({ ...state, taxYear: btn.dataset.year });
}

for (const btn of document.querySelectorAll('#territoryGroup .seg-btn')) {
  btn.onclick = () => applyState({ ...state, territory: btn.dataset.territory });
}

for (const btn of document.querySelectorAll('#regimeGroup .seg-btn')) {
  btn.onclick = () => applyState({ ...state, buyerRegime: btn.dataset.regime });
}

for (const btn of document.querySelectorAll('.preset-row .chip-btn')) {
  btn.onclick = () => {
    const cents = Number(btn.dataset.price) * 100;
    applyState({ ...state, priceCents: cents }, { syncInputs: true });
  };
}

priceInput.oninput = () => {
  applyState({ ...state, priceCents: parsePriceToCents(priceInput.value) }, { syncInputs: false });
};

priceInput.onblur = () => {
  if (state.priceCents === null) return;
  priceInput.value = formatInputEur(state.priceCents);
};

vptInput.oninput = () => {
  applyState({ ...state, vptCents: vptInput.value.trim() ? parsePriceToCents(vptInput.value) : 0 }, { syncInputs: false });
};

vptInput.onblur = () => {
  if (state.vptCents === null) return;
  vptInput.value = formatInputEur(state.vptCents);
};

el('clearPrice').onclick = () => {
  const prev = { ...state };
  applyState({ ...state, priceCents: 0 }, { syncInputs: true });
  priceInput.focus();
  if (prev.priceCents > 0) {
    showToast(activeMessages().clearPrice, { undoState: prev, durationMs: 3200 });
  }
};

el('halfShareToggle').onclick = () => {
  if (state.buyerRegime !== 'jovem') return;
  applyState({ ...state, jovemShare: state.jovemShare === 50 ? 100 : 50 });
};

el('share').onclick = async () => {
  if (!amountsValid()) return;
  const t = activeMessages();
  const url = buildShareUrl();
  const summary = buildSummaryText(false);
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: t.appTitle, text: summary, url });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  await copyTextWithFallback(`${summary}\n${url}`, t.shareCopied);
};

el('copySummary').onclick = () => amountsValid() && copyTextWithFallback(buildSummaryText(false), activeMessages().summaryCopied);

el('resetBtn').onclick = () => {
  const prev = { ...state };
  applyState({ ...DEFAULTS }, { syncInputs: true });
  showToast(activeMessages().resetDone, { undoState: prev, durationMs: 3500 });
};

el('printBtn').onclick = () => amountsValid() && window.print();
el('csvBtn').onclick = () => amountsValid() && exportCsv();

// Boot
state = loadInitialState();
priceInput.value = formatInputEur(state.priceCents);
vptInput.value = formatInputEur(state.vptCents);
translate();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:')
      ? (location.origin + location.pathname)
      : 'https://peterkuo.github.io/pt-imt-buy/';
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    await copyTextWithFallback(u, activeMessages().shareCopied);
  });
})();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  function getFields() {
    var form = document.querySelector('main form') || document.querySelector('form') || document.querySelector('main') || document.body;
    if (!form) return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = v.closest('.kpi, .kpi-card, .metric, div');
      var lblEl = card ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1) {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = /^https?:$/.test(location.protocol);
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = document.documentElement.lang || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn) return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      btn.disabled = !!copyBtn.disabled;
      new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
        .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (navigator.share) {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      area.focus();
      area.select();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(initShareResult, 0); });
  else setTimeout(initShareResult, 0);
})();
