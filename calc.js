'use strict';

// Portugal Property Purchase Tax Engine:
// - IMT (Imposto Municipal sobre as Transmissões Onerosas de Imóveis), CIMT Art. 17.º
// - Imposto do Selo (Verba 1.1 TGIS: 0.8%)
// - IMT Jovem (Decreto-Lei n.º 48-A/2024, Orçamento do Estado 2025 & 2026)
// - Mainland (Continente) & Autonomous Regions (Açores e Madeira, +25% bracket limits, Lei n.º 21/90)
// All monetary calculations run in integer Euro cents (1 EUR = 100 cents) to prevent floating-point drift.

(function (root) {
  const LAW_META = Object.freeze({
    region: 'PT',
    taxYear: '2025-2026',
    effectiveFrom: '2025-01-01',
    reviewDue: '2027-01-01',
    authority: 'Autoridade Tributária e Aduaneira (AT)',
    officialUrl: 'https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cimt/Pages/codigo-do-imt-indice.aspx'
  });

  const MAX_PRICE_EUR = 50_000_000;
  const MAX_PRICE_CENTS = MAX_PRICE_EUR * 100;
  const IMPOSTO_SELO_BPS = 80; // 0.8%

  // Continente progressive & flat brackets in EUR; rates in basis points (100 bps = 1%).
  // For Autonomous Regions (Açores & Madeira), statutory limits are +25% rounded to nearest EUR.
  const CONTINENTE_TABLES = Object.freeze({
    '2025': Object.freeze({
      sourceNote: 'OE 2025 · Ofício-Circulado n.º 40128/2025',
      jovemFullCapEur: 324058,
      jovemPartialCapEur: 648022,
      hpp: Object.freeze([
        { fromEur: 0, toEur: 104261, rateBps: 0, flat: false },
        { fromEur: 104261, toEur: 142618, rateBps: 200, flat: false },
        { fromEur: 142618, toEur: 194458, rateBps: 500, flat: false },
        { fromEur: 194458, toEur: 324058, rateBps: 700, flat: false },
        { fromEur: 324058, toEur: 648022, rateBps: 800, flat: false },
        { fromEur: 648022, toEur: 1128287, rateBps: 600, flat: true },
        { fromEur: 1128287, toEur: Infinity, rateBps: 750, flat: true }
      ]),
      secondary: Object.freeze([
        { fromEur: 0, toEur: 104261, rateBps: 100, flat: false },
        { fromEur: 104261, toEur: 142618, rateBps: 200, flat: false },
        { fromEur: 142618, toEur: 194458, rateBps: 500, flat: false },
        { fromEur: 194458, toEur: 324058, rateBps: 700, flat: false },
        { fromEur: 324058, toEur: 621501, rateBps: 800, flat: false },
        { fromEur: 621501, toEur: 1128287, rateBps: 600, flat: true },
        { fromEur: 1128287, toEur: Infinity, rateBps: 750, flat: true }
      ])
    }),
    '2026': Object.freeze({
      sourceNote: 'OE 2026 · Portal das Finanças',
      jovemFullCapEur: 330539,
      jovemPartialCapEur: 660982,
      hpp: Object.freeze([
        { fromEur: 0, toEur: 106346, rateBps: 0, flat: false },
        { fromEur: 106346, toEur: 145470, rateBps: 200, flat: false },
        { fromEur: 145470, toEur: 198347, rateBps: 500, flat: false },
        { fromEur: 198347, toEur: 330539, rateBps: 700, flat: false },
        { fromEur: 330539, toEur: 660982, rateBps: 800, flat: false },
        { fromEur: 660982, toEur: 1150853, rateBps: 600, flat: true },
        { fromEur: 1150853, toEur: Infinity, rateBps: 750, flat: true }
      ]),
      secondary: Object.freeze([
        { fromEur: 0, toEur: 106346, rateBps: 100, flat: false },
        { fromEur: 106346, toEur: 145470, rateBps: 200, flat: false },
        { fromEur: 145470, toEur: 198347, rateBps: 500, flat: false },
        { fromEur: 198347, toEur: 330539, rateBps: 700, flat: false },
        { fromEur: 330539, toEur: 633931, rateBps: 800, flat: false },
        { fromEur: 633931, toEur: 1150853, rateBps: 600, flat: true },
        { fromEur: 1150853, toEur: Infinity, rateBps: 750, flat: true }
      ])
    })
  });

  function scaleEur(eur, territory) {
    if (!Number.isFinite(eur)) return Infinity;
    return territory === 'ilhas' ? Math.round(eur * 1.25) : eur;
  }

  function buildBrackets(taxYear, territory, kind) {
    const yearKey = taxYear === '2025' ? '2025' : '2026';
    const terrKey = territory === 'ilhas' ? 'ilhas' : 'continente';
    const base = CONTINENTE_TABLES[yearKey];
    const source = kind === 'secondary' ? base.secondary : base.hpp;
    return {
      year: yearKey,
      territory: terrKey,
      sourceNote: base.sourceNote,
      jovemFullCapCents: scaleEur(base.jovemFullCapEur, terrKey) * 100,
      jovemPartialCapCents: scaleEur(base.jovemPartialCapEur, terrKey) * 100,
      bands: source.map(b => ({
        fromCents: scaleEur(b.fromEur, terrKey) * 100,
        toCents: b.toEur === Infinity ? Infinity : scaleEur(b.toEur, terrKey) * 100,
        rateBps: b.rateBps,
        flat: b.flat
      }))
    };
  }

  function parseIsoDateUtcMs(isoStr) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoStr || '').trim());
    if (!m) return NaN;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function isLawReviewDue(nowMs = Date.now()) {
    const dueMs = parseIsoDateUtcMs(LAW_META.reviewDue);
    if (!Number.isFinite(dueMs)) return false;
    return Number(nowMs) >= dueMs;
  }

  function clampCents(value, fallbackCents = 0) {
    const num = Number(value);
    if (!Number.isFinite(num)) return fallbackCents;
    return Math.min(MAX_PRICE_CENTS, Math.max(0, Math.round(num)));
  }

  function eurToCents(eurValue, fallbackCents = 0) {
    const num = Number(eurValue);
    if (!Number.isFinite(num)) return fallbackCents;
    return clampCents(Math.round(num * 100), fallbackCents);
  }

  function computeStandardImt(baseCents, bands) {
    if (baseCents <= 0) {
      return {
        imtCents: 0,
        marginalBps: bands[0]?.rateBps ?? 0,
        isFlat: false,
        rows: bands.filter(b => !b.flat).map(b => ({
          fromCents: b.fromCents,
          toCents: b.toCents,
          taxableCents: 0,
          rateBps: b.rateBps,
          taxCents: 0,
          kind: 'band'
        }))
      };
    }

    const activeBand = bands.find(b => baseCents > b.fromCents && baseCents <= b.toCents) || bands[bands.length - 1];
    if (activeBand.flat) {
      const imtCents = Math.round((baseCents * activeBand.rateBps) / 10000);
      return {
        imtCents,
        marginalBps: activeBand.rateBps,
        isFlat: true,
        rows: [{
          fromCents: 0,
          toCents: activeBand.toCents,
          taxableCents: baseCents,
          rateBps: activeBand.rateBps,
          taxCents: imtCents,
          kind: 'flat'
        }]
      };
    }

    const progBands = bands.filter(b => !b.flat);
    const rows = [];
    let rawSum = 0;
    let lastActiveIdx = -1;
    for (let i = 0; i < progBands.length; i++) {
      const b = progBands[i];
      const taxableCents = baseCents > b.fromCents
        ? Math.max(0, Math.min(baseCents, b.toCents) - b.fromCents)
        : 0;
      const taxCents = Math.round((taxableCents * b.rateBps) / 10000);
      if (taxableCents > 0) lastActiveIdx = i;
      rawSum += taxCents;
      rows.push({
        fromCents: b.fromCents,
        toCents: b.toCents,
        taxableCents,
        rateBps: b.rateBps,
        taxCents,
        kind: 'band'
      });
    }

    // Reconcile against AT continuous formula (Base * rate - parcela) only if sub-euro cents caused 1c rounding drift
    let parcelCents = 0;
    for (let i = 0; i < progBands.length; i++) {
      const b = progBands[i];
      if (baseCents <= b.toCents) {
        const expected = Math.round((baseCents * b.rateBps) / 10000) - parcelCents;
        const diff = expected - rawSum;
        if (diff !== 0 && lastActiveIdx >= 0) {
          rows[lastActiveIdx].taxCents += diff;
          rawSum += diff;
        }
        break;
      }
      const nextRate = progBands[i + 1] ? progBands[i + 1].rateBps : b.rateBps;
      parcelCents += Math.round((b.toCents * (nextRate - b.rateBps)) / 10000);
    }

    return {
      imtCents: Math.max(0, rawSum),
      marginalBps: activeBand.rateBps,
      isFlat: false,
      rows
    };
  }

  function computeSingleJovem(baseCents, table) {
    const fullCap = table.jovemFullCapCents;
    const partialCap = table.jovemPartialCapCents;

    if (baseCents <= 0) {
      return {
        status: 'exempt',
        imtCents: 0,
        isCents: 0,
        isTaxableBaseCents: 0,
        marginalBps: 0,
        rows: [{
          fromCents: 0,
          toCents: fullCap,
          taxableCents: 0,
          rateBps: 0,
          taxCents: 0,
          kind: 'exempt'
        }]
      };
    }

    if (baseCents <= fullCap) {
      return {
        status: 'exempt',
        imtCents: 0,
        isCents: 0,
        isTaxableBaseCents: 0,
        marginalBps: 0,
        rows: [{
          fromCents: 0,
          toCents: fullCap,
          taxableCents: baseCents,
          rateBps: 0,
          taxCents: 0,
          kind: 'exempt'
        }]
      };
    }

    if (baseCents <= partialCap) {
      const excessCents = baseCents - fullCap;
      const imtCents = Math.round((excessCents * 800) / 10000);
      const isCents = Math.round((excessCents * IMPOSTO_SELO_BPS) / 10000);
      return {
        status: 'partial',
        imtCents,
        isCents,
        isTaxableBaseCents: excessCents,
        marginalBps: 800,
        rows: [
          {
            fromCents: 0,
            toCents: fullCap,
            taxableCents: fullCap,
            rateBps: 0,
            taxCents: 0,
            kind: 'exempt'
          },
          {
            fromCents: fullCap,
            toCents: partialCap,
            taxableCents: excessCents,
            rateBps: 800,
            taxCents: imtCents,
            kind: 'band'
          }
        ]
      };
    }

    // Above partialCap: IMT Jovem eligibility is lost completely -> standard HPP flat rate + full 0.8% IS
    const hppRes = computeStandardImt(baseCents, table.bands);
    const isCents = Math.round((baseCents * IMPOSTO_SELO_BPS) / 10000);
    return {
      status: 'lost',
      imtCents: hppRes.imtCents,
      isCents,
      isTaxableBaseCents: baseCents,
      marginalBps: hppRes.marginalBps,
      rows: hppRes.rows
    };
  }

  function normalizeInput(input = {}) {
    const taxYear = input.taxYear === '2025' ? '2025' : '2026';
    const territory = input.territory === 'ilhas' ? 'ilhas' : 'continente';
    const buyerRegime = ['jovem', 'hpp', 'secondary'].includes(input.buyerRegime) ? input.buyerRegime : 'jovem';
    const priceCents = input.priceCents !== undefined
      ? clampCents(input.priceCents, 0)
      : eurToCents(input.priceEur ?? 300000, 0);
    const vptCents = input.vptCents !== undefined
      ? clampCents(input.vptCents, 0)
      : eurToCents(input.vptEur ?? 0, 0);
    const jovemShare = Number(input.jovemShare) === 50 ? 50 : 100;
    return { taxYear, territory, buyerRegime, priceCents, vptCents, jovemShare };
  }

  function calculatePtPropertyTax(rawInput = {}) {
    const cfg = normalizeInput(rawInput);
    const taxableBaseCents = Math.max(cfg.priceCents, cfg.vptCents);
    const vptApplied = cfg.vptCents > cfg.priceCents && cfg.vptCents > 0;

    const hppTable = buildBrackets(cfg.taxYear, cfg.territory, 'hpp');
    const secTable = buildBrackets(cfg.taxYear, cfg.territory, 'secondary');

    const hppStd = computeStandardImt(taxableBaseCents, hppTable.bands);
    const hppIsCents = Math.round((taxableBaseCents * IMPOSTO_SELO_BPS) / 10000);
    const hppTotalTaxCents = hppStd.imtCents + hppIsCents;

    const secStd = computeStandardImt(taxableBaseCents, secTable.bands);
    const secIsCents = hppIsCents;
    const secTotalTaxCents = secStd.imtCents + secIsCents;

    const jovemSingle = computeSingleJovem(taxableBaseCents, hppTable);
    const jovemFullTotalCents = jovemSingle.imtCents + jovemSingle.isCents;

    let imtCents = 0;
    let isCents = 0;
    let isTaxableBaseCents = taxableBaseCents;
    let marginalBps = 0;
    let rows = [];
    let jovemStatus = 'na';

    if (cfg.buyerRegime === 'secondary') {
      imtCents = secStd.imtCents;
      isCents = secIsCents;
      marginalBps = secStd.marginalBps;
      rows = secStd.rows;
    } else if (cfg.buyerRegime === 'hpp') {
      imtCents = hppStd.imtCents;
      isCents = hppIsCents;
      marginalBps = hppStd.marginalBps;
      rows = hppStd.rows;
    } else {
      jovemStatus = jovemSingle.status;
      if (cfg.jovemShare === 50 && jovemSingle.status !== 'lost') {
        // 50% eligible buyer + 50% standard HPP buyer
        const jImt = Math.round(jovemSingle.imtCents / 2);
        const hImt = Math.round(hppStd.imtCents / 2);
        const jIs = Math.round(jovemSingle.isCents / 2);
        const hIs = Math.round(hppIsCents / 2);
        imtCents = jImt + hImt;
        isCents = jIs + hIs;
        isTaxableBaseCents = Math.round((jovemSingle.isTaxableBaseCents + taxableBaseCents) / 2);
        marginalBps = Math.max(jovemSingle.marginalBps, hppStd.marginalBps);
        // Scale displayed rows cleanly by 50% split summary: keep full bracket view annotated or blended
        rows = jovemSingle.rows.map(r => ({
          ...r,
          taxCents: Math.round(r.taxCents / 2)
        }));
        const sumJ = rows.reduce((a, r) => a + r.taxCents, 0);
        const hppPartImt = imtCents - sumJ;
        if (hppPartImt > 0) {
          rows.push({
            fromCents: 0,
            toCents: taxableBaseCents,
            taxableCents: taxableBaseCents,
            rateBps: hppStd.marginalBps,
            taxCents: hppPartImt,
            kind: 'cobuyer_hpp'
          });
        }
      } else {
        imtCents = jovemSingle.imtCents;
        isCents = jovemSingle.isCents;
        isTaxableBaseCents = jovemSingle.isTaxableBaseCents;
        marginalBps = jovemSingle.marginalBps;
        rows = jovemSingle.rows;
      }
    }

    const totalTaxCents = imtCents + isCents;
    const totalOutlayCents = cfg.priceCents + totalTaxCents;
    const effectiveRatePct = taxableBaseCents > 0 ? (totalTaxCents / taxableBaseCents) * 100 : 0;
    const imtEffectivePct = taxableBaseCents > 0 ? (imtCents / taxableBaseCents) * 100 : 0;
    const savingsVsHppCents = Math.max(0, hppTotalTaxCents - totalTaxCents);

    const notices = [];
    if (vptApplied) notices.push('vpt_override');
    if (cfg.buyerRegime === 'jovem') {
      if (jovemStatus === 'exempt' && taxableBaseCents > 0) {
        notices.push('jovem_full_exempt');
      } else if (jovemStatus === 'partial') {
        notices.push('jovem_partial_exempt');
      } else if (jovemStatus === 'lost') {
        notices.push('jovem_lost_cap');
      }
      if (cfg.jovemShare === 50 && jovemStatus !== 'lost' && taxableBaseCents > 0) {
        notices.push('jovem_half_share');
      }
    }

    return {
      config: cfg,
      lawMeta: LAW_META,
      sourceNote: hppTable.sourceNote,
      jovemFullCapCents: hppTable.jovemFullCapCents,
      jovemPartialCapCents: hppTable.jovemPartialCapCents,
      taxableBaseCents,
      vptApplied,
      imtCents,
      isCents,
      isTaxableBaseCents,
      totalTaxCents,
      totalOutlayCents,
      effectiveRatePct,
      imtEffectivePct,
      marginalBps,
      jovemStatus,
      savingsVsHppCents,
      rows,
      comparison: {
        jovem: { imtCents: jovemSingle.imtCents, isCents: jovemSingle.isCents, totalTaxCents: jovemFullTotalCents },
        hpp: { imtCents: hppStd.imtCents, isCents: hppIsCents, totalTaxCents: hppTotalTaxCents },
        secondary: { imtCents: secStd.imtCents, isCents: secIsCents, totalTaxCents: secTotalTaxCents }
      },
      notices
    };
  }

  // Parse whole strings. Never discard a sign or round excess decimal places.
  function parsePriceToCents(raw) {
    const text = String(raw ?? '').trim();
    const match = /^(\d+|[1-9]\d{0,2}(?:[ \u00a0\u202f]\d{3})+)(?:[,.](\d{1,2}))?$/.exec(text)
      || /^([1-9]\d{0,2}(?:,\d{3})+)\.(\d{1,2})$/.exec(text)
      || /^([1-9]\d{0,2}(?:\.\d{3})+),(\d{1,2})$/.exec(text);
    if (!match) return null;
    const euros = Number(match[1].replace(/[., \u00a0\u202f]/g, ''));
    const cents = euros * 100 + Number((match[2] || '').padEnd(2, '0'));
    return cents <= MAX_PRICE_CENTS ? cents : null;
  }

  const api = {
    parsePriceToCents,
    LAW_META,
    MAX_PRICE_EUR,
    MAX_PRICE_CENTS,
    IMPOSTO_SELO_BPS,
    parseIsoDateUtcMs,
    isLawReviewDue,
    clampCents,
    eurToCents,
    buildBrackets,
    normalizeInput,
    calculatePtPropertyTax
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.PtImtCalc = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
