import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {parsePriceToCents:parse, calculatePtPropertyTax:calculate} = createRequire(import.meta.url)('../calc.js');

test('Reject invalid signs, ambiguous groups, excess precision and out-of-range prices', () => {
  for (const input of ['-450,000','−450,000','450,000','450.000','1,2,3','12 34','1e6','+750','50 000 000,01','']) {
    assert.equal(parse(input), null, input);
  }
  for (const input of ['330540.51','330540,51','330.540,51','330,540.51','330 540,51']) {
    assert.equal(parse(input),33054051);
  }
  assert.equal(parse('50 000 000,00'),5000000000);
});

test('Integer cents survive the purchase threshold', () => {
  for (const [input, expected] of [['330539',0],['330540',9],['330540,51',13]]) {
    const result = calculate({priceCents:parse(input),buyerRegime:'jovem',taxYear:2026});
    assert.equal(result.totalTaxCents,expected);
  }
});
