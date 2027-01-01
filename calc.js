'use strict';

// Single-Engine Adapter for Portugal Property Purchase Tax (PT IMT & IMT Jovem + 0.8% Imposto do Selo).
// All statutory tax calculations execute exclusively through CalculatorKit.createCalculatorEngine(CalculatorDescriptor)
// compiled from tools/calculator-kit/descriptor.json (zero duplicate formula logic).

(function (root) {
  const CK = (typeof module !== 'undefined' && module.exports)
    ? require('./calc-kit.js')
    : root.CalculatorKit;
  const DESC = (typeof module !== 'undefined' && module.exports)
    ? require('./calc-descriptor.js')
    : root.CalculatorDescriptor;

  if (!CK || !DESC) {
    throw new Error('pt-imt-buy: calc-kit.js and calc-descriptor.js must be loaded before calc.js');
  }

  const ENGINE = CK.createCalculatorEngine(DESC);

  const STORAGE_KEY_V1 = 'pt-imt-buy.state.v1';
  const STORAGE_KEY_V2 = 'pt-imt-buy.state.v2';
  const MAX_PRICE_EUR = 50_000_000;
  const MAX_PRICE_CENTS = MAX_PRICE_EUR * 100;
  const IMPOSTO_SELO_BPS = 80; // 0.8%

  const LAW_META = Object.freeze({
    region: DESC.LAW_META.region,
    taxYear: DESC.LAW_META.taxYear,
    effectiveFrom: DESC.LAW_META.effectiveFrom,
    reviewDue: DESC.LAW_META.reviewDue,
    authority: DESC.LAW_META.authority,
    officialUrl: DESC.LAW_META.officialUrl
  });

  function toNum(v) {
    return typeof v === 'bigint' ? CK.toSafeIntegerOrThrow(v) : Number(v);
  }

  function parseIsoDateUtcMs(isoStr) {
    const parsed = CK.parseStrictIsoDate(String(isoStr || '').trim());
    if (parsed.status !== 'ok') return NaN;
    return parsed.value.dayIndex * 86400000;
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

  // Parse whole strings strictly. Never discard a sign or round excess decimal places.
  // Supports Portuguese and English decimal/grouping styles (comma/dot decimal, space grouping, full mixed).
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

  function buildBrackets(taxYear, territory, kind) {
    const yearKey = taxYear === '2025' ? '2025' : '2026';
    const terrKey = territory === 'ilhas' ? 'ilhas' : 'continente';
    const pSet = DESC.params[yearKey === '2025' ? 'pt2025' : 'pt2026'];
    const tParams = pSet[terrKey];
    const prog = kind === 'secondary' ? tParams.secProgTiers : tParams.hppProgTiers;
    const whole = kind === 'secondary' ? tParams.secWholeTiers : tParams.hppWholeTiers;
    const flatStartEur = Number(kind === 'secondary' ? tParams.secFlatStartCents : tParams.hppFlatStartCents) / 100;

    const bands = [];
    let prevEur = 0;
    for (let i = 0; i < prog.length; i++) {
      const toEur = i === prog.length - 1 ? flatStartEur : Number(prog[i].upTo);
      bands.push({
        fromCents: prevEur * 100,
        toCents: toEur * 100,
        rateBps: Number(prog[i].rateNum),
        flat: false
      });
      prevEur = toEur;
    }
    let prevFlat = flatStartEur;
    for (const w of whole) {
      const toEur = w.upTo === null ? Infinity : Number(w.upTo);
      bands.push({
        fromCents: prevFlat * 100,
        toCents: toEur === Infinity ? Infinity : toEur * 100,
        rateBps: Number(w.rateNum),
        flat: true
      });
      prevFlat = toEur;
    }

    return {
      year: yearKey,
      territory: terrKey,
      sourceNote: pSet.sourceNote,
      jovemFullCapCents: Number(tParams.jovemFullCapCents),
      jovemPartialCapCents: Number(tParams.jovemPartialCapCents),
      bands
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

  function buildDisplayRows(breakdown, isFlat, flatToCents, totalImtCents, baseCents) {
    if (isFlat) {
      const first = breakdown[0];
      return [{
        fromCents: 0,
        toCents: flatToCents,
        taxableCents: baseCents,
        rateBps: toNum(first.rateNum),
        taxCents: totalImtCents,
        kind: 'flat'
      }];
    }
    const rows = [];
    let rawSum = 0;
    let lastActiveIdx = -1;
    for (let i = 0; i < breakdown.length; i++) {
      const b = breakdown[i];
      const taxableCents = toNum(b.taxable);
      const taxCents = toNum(b.charge);
      if (taxableCents > 0) lastActiveIdx = i;
      rawSum += taxCents;
      rows.push({
        fromCents: toNum(b.scaledFrom),
        toCents: b.scaledUpTo === null ? Infinity : toNum(b.scaledUpTo),
        taxableCents,
        rateBps: toNum(b.rateNum),
        taxCents,
        kind: 'band'
      });
    }
    // Reconcile 1c rounding difference caused by roundAt: 'total' onto the highest active slice
    const diff = totalImtCents - rawSum;
    if (diff !== 0 && lastActiveIdx >= 0) {
      rows[lastActiveIdx].taxCents += diff;
    }
    return rows;
  }

  function calculatePtPropertyTax(rawInput = {}) {
    const cfg = normalizeInput(rawInput);
    const evalDate = cfg.taxYear === '2025' ? '2025-06-01' : '2026-06-01';
    const evalRes = ENGINE.evaluate({
      priceEur: CK.formatMinorToDecimalString(BigInt(cfg.priceCents), 2, '.'),
      vptEur: CK.formatMinorToDecimalString(BigInt(cfg.vptCents), 2, '.'),
      territory: cfg.territory,
      buyerRegime: cfg.buyerRegime,
      jovemShare: String(cfg.jovemShare)
    }, { evaluationDate: evalDate });

    if (!evalRes.actionsAllowed) {
      throw new Error(`pt-imt-buy engine evaluation failed: ${evalRes.reason || evalRes.status}`);
    }

    const out = evalRes.snapshot.outputs;
    const pSet = DESC.params[cfg.taxYear === '2025' ? 'pt2025' : 'pt2026'];
    const taxableBaseCents = toNum(out.taxableBaseCents);
    const vptApplied = Boolean(out.vptApplied);
    const jovemFullCapCents = toNum(out.jovemFullCapCents);
    const jovemPartialCapCents = toNum(out.jovemPartialCapCents);
    const jovemStatus = String(out.jovemStatus);
    const imtCents = toNum(out.imtCents);
    const isCents = toNum(out.isCents);
    const isTaxableBaseCents = toNum(out.isTaxableBaseCents);
    const totalTaxCents = toNum(out.totalTaxCents);
    const totalOutlayCents = toNum(out.totalOutlayCents);
    const marginalBps = toNum(out.marginalBps);
    const savingsVsHppCents = toNum(out.savingsVsHppCents);

    const hppImtCents = toNum(out.hppImtCents);
    const hppIsCents = toNum(out.hppIsCents);
    const hppTotalTaxCents = toNum(out.hppTotalTaxCents);
    const secImtCents = toNum(out.secImtCents);
    const secIsCents = toNum(out.secIsCents);
    const secTotalTaxCents = toNum(out.secTotalTaxCents);
    const jovemImtCents = toNum(out.jovemImtCents);
    const jovemIsCents = toNum(out.jovemIsCents);
    const jovemTotalTaxCents = toNum(out.jovemTotalTaxCents);

    const hppTable = buildBrackets(cfg.taxYear, cfg.territory, 'hpp');
    const secTable = buildBrackets(cfg.taxYear, cfg.territory, 'secondary');
    const hppFlatBand = hppTable.bands.find(b => b.flat && taxableBaseCents > b.fromCents && taxableBaseCents <= b.toCents);
    const secFlatBand = secTable.bands.find(b => b.flat && taxableBaseCents > b.fromCents && taxableBaseCents <= b.toCents);

    let rows;
    if (cfg.buyerRegime === 'secondary') {
      rows = buildDisplayRows(out.secRows, Boolean(out.secIsFlat), secFlatBand ? secFlatBand.toCents : Infinity, secImtCents, taxableBaseCents);
    } else if (cfg.buyerRegime === 'hpp') {
      rows = buildDisplayRows(out.hppRows, Boolean(out.hppIsFlat), hppFlatBand ? hppFlatBand.toCents : Infinity, hppImtCents, taxableBaseCents);
    } else {
      let singleRows;
      if (taxableBaseCents <= 0) {
        singleRows = [{ fromCents: 0, toCents: jovemFullCapCents, taxableCents: 0, rateBps: 0, taxCents: 0, kind: 'exempt' }];
      } else if (jovemStatus === 'exempt') {
        singleRows = [{ fromCents: 0, toCents: jovemFullCapCents, taxableCents: taxableBaseCents, rateBps: 0, taxCents: 0, kind: 'exempt' }];
      } else if (jovemStatus === 'partial') {
        singleRows = [
          { fromCents: 0, toCents: jovemFullCapCents, taxableCents: jovemFullCapCents, rateBps: 0, taxCents: 0, kind: 'exempt' },
          { fromCents: jovemFullCapCents, toCents: jovemPartialCapCents, taxableCents: taxableBaseCents - jovemFullCapCents, rateBps: 800, taxCents: jovemImtCents, kind: 'band' }
        ];
      } else {
        singleRows = buildDisplayRows(out.hppRows, Boolean(out.hppIsFlat), hppFlatBand ? hppFlatBand.toCents : Infinity, hppImtCents, taxableBaseCents);
      }

      if (cfg.jovemShare === 50 && jovemStatus !== 'lost') {
        rows = singleRows.map(r => ({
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
            rateBps: toNum(out.hppMarginalBps),
            taxCents: hppPartImt,
            kind: 'cobuyer_hpp'
          });
        }
      } else {
        rows = singleRows;
      }
    }

    const effectiveRatePct = taxableBaseCents > 0 ? (totalTaxCents / taxableBaseCents) * 100 : 0;
    const imtEffectivePct = taxableBaseCents > 0 ? (imtCents / taxableBaseCents) * 100 : 0;

    const notices = [];
    if (vptApplied) notices.push('vpt_override');
    if (cfg.buyerRegime === 'jovem') {
      if (jovemStatus === 'exempt' && taxableBaseCents > 0) notices.push('jovem_full_exempt');
      else if (jovemStatus === 'partial') notices.push('jovem_partial_exempt');
      else if (jovemStatus === 'lost') notices.push('jovem_lost_cap');
      if (cfg.jovemShare === 50 && jovemStatus !== 'lost' && taxableBaseCents > 0) notices.push('jovem_half_share');
    }

    return {
      config: cfg,
      lawMeta: LAW_META,
      sourceNote: pSet.sourceNote,
      jovemFullCapCents,
      jovemPartialCapCents,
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
        jovem: { imtCents: jovemImtCents, isCents: jovemIsCents, totalTaxCents: jovemTotalTaxCents },
        hpp: { imtCents: hppImtCents, isCents: hppIsCents, totalTaxCents: hppTotalTaxCents },
        secondary: { imtCents: secImtCents, isCents: secIsCents, totalTaxCents: secTotalTaxCents }
      },
      notices
    };
  }

  function isValidPersistedState(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
    if (raw.schemaVersion !== undefined && raw.schemaVersion !== 1 && raw.schemaVersion !== 2) return false;
    if (!['2025', '2026'].includes(raw.taxYear)) return false;
    if (!['continente', 'ilhas'].includes(raw.territory)) return false;
    if (!['jovem', 'hpp', 'secondary'].includes(raw.buyerRegime)) return false;
    if (raw.jovemShare !== 50 && raw.jovemShare !== 100) return false;
    for (const k of ['priceCents', 'vptCents']) {
      if (raw[k] !== null && (!Number.isInteger(raw[k]) || raw[k] < 0 || raw[k] > MAX_PRICE_CENTS)) {
        return false;
      }
    }
    return true;
  }

  function transformV1ToV2(v1) {
    const clean = normalizeInput(v1 || {});
    for (const k of ['priceCents', 'vptCents']) {
      if (v1 && Object.hasOwn(v1, k) && (v1[k] === null || !Number.isInteger(v1[k]) || v1[k] < 0 || v1[k] > MAX_PRICE_CENTS)) {
        clean[k] = null;
      }
    }
    return { schemaVersion: 2, engineVersion: CK.ENGINE_VERSION, ...clean };
  }

  function projectV2ToV1(v2) {
    if (!isValidPersistedState(v2) || v2.schemaVersion !== 2) {
      return { lossless: false, v1State: null };
    }
    return {
      lossless: true,
      v1State: {
        schemaVersion: 1,
        taxYear: v2.taxYear,
        territory: v2.territory,
        buyerRegime: v2.buyerRegime,
        priceCents: v2.priceCents,
        vptCents: v2.vptCents,
        jovemShare: v2.jovemShare
      }
    };
  }

  // Non-destructive v1 -> v2 state migration helper (never deletes v1, never overwrites corrupt/future v2)
  function migratePtImtState(storage) {
    let existingV2Raw = null;
    try { existingV2Raw = storage.getItem(STORAGE_KEY_V2); } catch {
      return { status: 'storage-read-error', state: null, migrated: false };
    }
    if (existingV2Raw !== null) {
      let parsedV2;
      try { parsedV2 = JSON.parse(existingV2Raw); } catch {
        return { status: 'corrupt-v2-preserved', state: null, migrated: false };
      }
      if (typeof parsedV2?.schemaVersion === 'number' && parsedV2.schemaVersion > 2) {
        return { status: 'unsupported-future-schema-preserved', state: null, migrated: false };
      }
      if (isValidPersistedState(parsedV2) && parsedV2.schemaVersion === 2) {
        return { status: 'already-v2', state: parsedV2, migrated: false };
      }
      return { status: 'invalid-v2-preserved', state: null, migrated: false };
    }
    let rawV1 = null;
    try { rawV1 = storage.getItem(STORAGE_KEY_V1); } catch {
      return { status: 'storage-read-error', state: null, migrated: false };
    }
    if (rawV1 === null) return { status: 'empty', state: null, migrated: false };
    let parsedV1;
    try { parsedV1 = JSON.parse(rawV1); } catch {
      return { status: 'invalid-v1-preserved', state: null, migrated: false };
    }
    const v2 = transformV1ToV2(parsedV1);
    if (!isValidPersistedState(v2)) {
      return { status: 'validation-failed-preserved', state: null, migrated: false };
    }
    const serialized = JSON.stringify(v2);
    try {
      storage.setItem(STORAGE_KEY_V2, serialized);
      if (storage.getItem(STORAGE_KEY_V2) !== serialized) {
        return { status: 'readback-mismatch-preserved', state: null, migrated: false };
      }
    } catch {
      return { status: 'storage-write-error-preserved', state: null, migrated: false };
    }
    return { status: 'migrated', state: v2, migrated: true };
  }

  const api = {
    engine: ENGINE,
    descriptor: DESC,
    STORAGE_KEY_V1,
    STORAGE_KEY_V2,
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
    calculatePtPropertyTax,
    isValidPersistedState,
    transformV1ToV2,
    projectV2ToV1,
    migratePtImtState
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.PtImtCalc = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
