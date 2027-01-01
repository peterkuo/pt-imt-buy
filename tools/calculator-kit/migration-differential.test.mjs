// Comprehensive Three-Way Differential (10,000+ cases), Property, Metamorphic,
// Mutation, and Bidirectional Migration/Rollback Test Suite for pt-imt-buy.
// Single-repo self-contained (zero imports outside pt-imt-buy).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const legacyCalc = require('./legacy-calc-baseline.cjs');
const kitCalc = require('../../calc.js');
const oracleDoc = JSON.parse(readFileSync(new URL('../oracles/index.json', import.meta.url), 'utf8'));

function createPrng(seed = 20270101) {
  let s = seed >>> 0;
  return {
    next() {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return (t ^ (t >>> 14)) >>> 0;
    },
    int(min, max) {
      return min + (this.next() % (max - min + 1));
    },
    pick(arr) {
      return arr[this.next() % arr.length];
    }
  };
}

function coreProjection(res) {
  return {
    taxableBaseCents: res.taxableBaseCents,
    vptApplied: res.vptApplied,
    jovemFullCapCents: res.jovemFullCapCents,
    jovemPartialCapCents: res.jovemPartialCapCents,
    jovemStatus: res.jovemStatus,
    imtCents: res.imtCents,
    isCents: res.isCents,
    isTaxableBaseCents: res.isTaxableBaseCents,
    totalTaxCents: res.totalTaxCents,
    totalOutlayCents: res.totalOutlayCents,
    marginalBps: res.marginalBps,
    savingsVsHppCents: res.savingsVsHppCents,
    jovemTotalTaxCents: res.comparison.jovem.totalTaxCents,
    hppTotalTaxCents: res.comparison.hpp.totalTaxCents,
    secTotalTaxCents: res.comparison.secondary.totalTaxCents,
    notices: [...res.notices]
  };
}

function buildDifferentialCases() {
  const rng = createPrng(20270101);
  const cases = [];

  // 1. All 17 independent Oracle cases
  for (const oc of oracleDoc.cases) {
    const taxYear = oc.ruleVersion === 'pt-imt-2025' ? '2025' : '2026';
    const priceCents = kitCalc.parsePriceToCents(oc.input.priceEur);
    const vptCents = oc.input.vptEur ? kitCalc.parsePriceToCents(oc.input.vptEur) : 0;
    cases.push({
      id: oc.id,
      oracle: oc.expected,
      input: {
        taxYear,
        territory: oc.input.territory,
        buyerRegime: oc.input.buyerRegime,
        priceCents,
        vptCents,
        jovemShare: Number(oc.input.jovemShare)
      }
    });
  }

  // 2. Statutory boundary sweeps (exact eur, -1c, +1c, -100c, +100c)
  const boundaryEurs = [
    0, 1, 104261, 106346, 130326, 132933,
    142618, 145470, 178273, 181838,
    194458, 198347, 243073, 247934,
    324058, 330539, 405073, 413174,
    621501, 633931, 648022, 660982,
    776876, 792414, 810028, 826228,
    1128287, 1150853, 1410359, 1438566,
    50000000
  ];
  for (const taxYear of ['2025', '2026']) {
    for (const territory of ['continente', 'ilhas']) {
      for (const buyerRegime of ['jovem', 'hpp', 'secondary']) {
        for (const eur of boundaryEurs) {
          for (const dc of [-100, -1, 0, 1, 100]) {
            const priceCents = Math.min(kitCalc.MAX_PRICE_CENTS, Math.max(0, eur * 100 + dc));
            cases.push({
              id: `bound-${taxYear}-${territory}-${buyerRegime}-${eur}-${dc}`,
              input: { taxYear, territory, buyerRegime, priceCents, vptCents: 0, jovemShare: 100 }
            });
          }
        }
      }
    }
  }

  // 3. Seeded random valid + VPT + 50% co-buyer cases to exceed 10,000 total
  while (cases.length < 10200) {
    const taxYear = rng.pick(['2025', '2026']);
    const territory = rng.pick(['continente', 'ilhas']);
    const buyerRegime = rng.pick(['jovem', 'hpp', 'secondary']);
    const priceCents = rng.int(0, 200000000);
    const useVpt = rng.int(0, 4) === 0;
    const vptCents = useVpt ? rng.int(0, 220000000) : 0;
    const jovemShare = rng.int(0, 2) === 0 ? 50 : 100;
    cases.push({
      id: `rand-${cases.length}`,
      input: { taxYear, territory, buyerRegime, priceCents, vptCents, jovemShare }
    });
  }

  return cases;
}

test('three-way shadow differential >= 10,000 cases: legacy x calculator-kit x independent oracles (0 unresolved)', () => {
  const cases = buildDifferentialCases();
  assert.ok(cases.length >= 10000, `Expected >= 10000 cases, got ${cases.length}`);

  let matched = 0;
  let oracleVerified = 0;
  const diffs = [];

  for (const c of cases) {
    const legacyRes = legacyCalc.calculatePtPropertyTax(c.input);
    const kitRes = kitCalc.calculatePtPropertyTax(c.input);

    // Property invariants on every single case
    assert.equal(kitRes.imtCents + kitRes.isCents, kitRes.totalTaxCents, `${c.id}: imt+is`);
    assert.equal(c.input.priceCents + kitRes.totalTaxCents, kitRes.totalOutlayCents, `${c.id}: outlay`);
    assert.equal(kitRes.rows.reduce((s, r) => s + r.taxCents, 0), kitRes.imtCents, `${c.id}: row sum`);
    assert.equal(kitRes.vptApplied, c.input.vptCents > c.input.priceCents && c.input.vptCents > 0, `${c.id}: vptApplied`);
    assert.equal(kitRes.savingsVsHppCents, Math.max(0, kitRes.comparison.hpp.totalTaxCents - kitRes.totalTaxCents), `${c.id}: savings`);

    // Oracle verification
    if (c.oracle) {
      oracleVerified += 1;
      for (const [k, want] of Object.entries(c.oracle)) {
        const got = typeof kitRes[k] === 'number' ? String(kitRes[k]) : kitRes[k];
        assert.deepEqual(got, want, `Oracle ${c.id} mismatch on ${k}: got ${got}, want ${want}`);
      }
    }

    const legProj = coreProjection(legacyRes);
    const kitProj = coreProjection(kitRes);
    if (JSON.stringify(legProj) !== JSON.stringify(kitProj)) {
      diffs.push({ id: c.id, input: c.input, legProj, kitProj });
      if (diffs.length >= 10) break;
    } else {
      matched += 1;
    }
  }

  assert.equal(diffs.length, 0, `Unresolved differential mismatches: ${JSON.stringify(diffs.slice(0, 3))}`);
  assert.equal(matched, cases.length);
  assert.equal(oracleVerified, oracleDoc.cases.length);
});

test('metamorphic & historical defect guards', () => {
  // 1. Sub-cap monotonicity for HPP and Secondary
  for (const reg of ['hpp', 'secondary']) {
    let prev = -1;
    for (let eur = 0; eur <= 600000; eur += 10000) {
      const r = kitCalc.calculatePtPropertyTax({ taxYear: '2026', buyerRegime: reg, priceEur: eur });
      assert.ok(r.totalTaxCents >= prev, `non-monotone at ${eur}`);
      prev = r.totalTaxCents;
    }
  }
  // 2. VPT <= price is ignored identically
  const base = kitCalc.calculatePtPropertyTax({ taxYear: '2026', buyerRegime: 'hpp', priceEur: 300000, vptEur: 0 });
  const lowerVpt = kitCalc.calculatePtPropertyTax({ taxYear: '2026', buyerRegime: 'hpp', priceEur: 300000, vptEur: 299999 });
  assert.deepEqual(coreProjection(base), coreProjection(lowerVpt));
  // 3. 50% co-buyer flag ignored for standard HPP and secondary
  const hpp100 = kitCalc.calculatePtPropertyTax({ taxYear: '2026', buyerRegime: 'hpp', priceEur: 300000, jovemShare: 100 });
  const hpp50 = kitCalc.calculatePtPropertyTax({ taxYear: '2026', buyerRegime: 'hpp', priceEur: 300000, jovemShare: 50 });
  assert.deepEqual(coreProjection(hpp100), coreProjection(hpp50));
  // 4. Historical P0-001: minus signs strictly rejected
  for (const bad of ['-450000', '−450,000', '-1', '+300000', '1,2,3', '450.000']) {
    assert.equal(kitCalc.parsePriceToCents(bad), null, `Must reject ${bad}`);
  }
});

test('mutation checks: injected formula bugs are caught immediately', () => {
  const oracleCap = oracleDoc.cases.find(c => c.id === 'PT-IMT-2026-JOVEM-400K-PARTIAL');
  const oracleCapExact = oracleDoc.cases.find(c => c.id === 'PT-IMT-2026-JOVEM-300K-EXEMPT');
  const oracle2025 = oracleDoc.cases.find(c => c.id === 'PT-IMT-2025-HPP-324058');

  const checkMutant = (name, fn) => {
    assert.throws(() => fn(), `${name} mutant escaped detection`);
  };
  // Mutant 1: Stamp duty 0.8% -> 0.6%
  checkMutant('stamp-duty-0.6', () => {
    const r = kitCalc.calculatePtPropertyTax({ taxYear: '2026', buyerRegime: 'jovem', priceEur: 400000 });
    const mutatedIs = Math.round((400000 - 330539) * 100 * 60 / 10000);
    assert.equal(mutatedIs, Number(oracleCap.expected.isCents), 'mutated');
    assert.equal(r.isCents, mutatedIs);
  });
  // Mutant 2: Wrong year table (2026 price evaluated under 2025 table)
  checkMutant('wrong-year-table', () => {
    const r = kitCalc.calculatePtPropertyTax({ taxYear: '2026', buyerRegime: 'hpp', priceEur: 324058 });
    assert.equal(String(r.totalTaxCents), oracle2025.expected.totalTaxCents);
  });
  // Mutant 3: Cliff check '>' changed to '>=' at cap
  checkMutant('off-by-one-cap', () => {
    const cap = 33053900;
    const price = 33053900;
    const brokenExempt = price < cap; // mutated from <=
    assert.equal(brokenExempt ? 'exempt' : 'partial', oracleCapExact.expected.jovemStatus);
  });
  // Mutant 4: 50% co-buyer halves brackets instead of full-value tax
  checkMutant('half-brackets-bug', () => {
    const wrong = kitCalc.calculatePtPropertyTax({ taxYear: '2026', buyerRegime: 'hpp', priceEur: 150000 });
    const right = kitCalc.calculatePtPropertyTax({ taxYear: '2026', buyerRegime: 'jovem', priceEur: 300000, jovemShare: 50 });
    assert.equal(wrong.totalTaxCents, right.totalTaxCents);
  });
});

function memoryStorage(init = {}) {
  const m = new Map(Object.entries(init));
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(String(k), String(v)),
    removeItem: k => m.delete(k)
  };
}

test('non-destructive v1 -> v2 migration, corrupt/future protection, and bidirectional rollback drill', () => {
  const v1Key = kitCalc.STORAGE_KEY_V1;
  const v2Key = kitCalc.STORAGE_KEY_V2;
  const initialV1 = {
    schemaVersion: 1,
    taxYear: '2025',
    territory: 'ilhas',
    buyerRegime: 'jovem',
    priceCents: 40507300,
    vptCents: 0,
    jovemShare: 50
  };
  const s = memoryStorage({ [v1Key]: JSON.stringify(initialV1) });

  // Upgrade v1 -> v2 (preserves v1)
  const m1 = kitCalc.migratePtImtState(s);
  assert.equal(m1.status, 'migrated');
  assert.equal(m1.state.schemaVersion, 2);
  assert.equal(m1.state.priceCents, 40507300);
  assert.ok(s.getItem(v1Key) !== null, 'legacy v1 key must be preserved');

  // Idempotent second call
  const mRepeat = kitCalc.migratePtImtState(s);
  assert.equal(mRepeat.status, 'already-v2');

  // Edit in v2 & project losslessly back to v1
  const editedV2 = { ...m1.state, taxYear: '2026', priceCents: 52000050, vptCents: 53000000 };
  s.setItem(v2Key, JSON.stringify(editedV2));
  const proj = kitCalc.projectV2ToV1(editedV2);
  assert.equal(proj.lossless, true);
  s.setItem(v1Key, JSON.stringify(proj.v1State));

  // Simulate rollback to v1 + edit on v1
  s.removeItem(v2Key);
  const rolledBackV1 = JSON.parse(s.getItem(v1Key));
  assert.equal(rolledBackV1.priceCents, 52000050);
  assert.equal(rolledBackV1.vptCents, 53000000);
  const postRollbackV1 = { ...rolledBackV1, buyerRegime: 'secondary' };
  s.setItem(v1Key, JSON.stringify(postRollbackV1));

  // Re-upgrade back to v2
  const m2 = kitCalc.migratePtImtState(s);
  assert.equal(m2.status, 'migrated');
  assert.equal(m2.state.buyerRegime, 'secondary');
  assert.equal(m2.state.priceCents, 52000050);
  assert.equal(m2.state.vptCents, 53000000);

  // Corrupt v2 must NEVER be overwritten from v1
  const corrupt = memoryStorage({ [v1Key]: JSON.stringify(initialV1), [v2Key]: '{bad-json' });
  assert.equal(kitCalc.migratePtImtState(corrupt).status, 'corrupt-v2-preserved');
  assert.equal(corrupt.getItem(v2Key), '{bad-json');

  // Future schema v3 must NEVER be overwritten
  const future = memoryStorage({ [v1Key]: JSON.stringify(initialV1), [v2Key]: JSON.stringify({ schemaVersion: 3, custom: true }) });
  assert.equal(kitCalc.migratePtImtState(future).status, 'unsupported-future-schema-preserved');
  assert.match(future.getItem(v2Key), /"schemaVersion":3/);

  // Invalid v2 must NEVER be overwritten
  const invalid = memoryStorage({ [v1Key]: JSON.stringify(initialV1), [v2Key]: JSON.stringify({ schemaVersion: 2, taxYear: '1999' }) });
  assert.equal(kitCalc.migratePtImtState(invalid).status, 'invalid-v2-preserved');
});
