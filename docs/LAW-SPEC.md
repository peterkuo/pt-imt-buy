# LAW-SPEC: Portugal 2026 Property Transfer Tax — IMT & IMT Jovem + Stamp Duty (`pt-imt-buy`)

## 1. Metadata & Effective Window
- **App Slug**: `pt-imt-buy`
- **Jurisdiction**: Portugal (PT — Autoridade Tributária e Aduaneira / AT)
- **Statute / Scheme**: Código do IMT (CIMT Art. 17 Continente HPP 2026 Brackets — OE 2026), DL n.º 48-A/2024 (*IMT Jovem* <= 35 yrs 1st HPP Exempt up to €330,539, 8% Marginal up to €660,982), & CIS Verba 1.1 (0.8% Stamp Duty)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: EUR (€); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Portal das Finanças (AT) | Código do IMT (Art. 17.º — Tabelas IMT Continente HPP 2026 & IMT Jovem até €330.539) | https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cimt/Pages/codigo-do-imt-indice.aspx |
| S2 | Portal das Finanças (AT) | Código do Imposto do Selo (Verba 1.1 — 0,8 % aquisição onerosa de imóveis; isenção IMT Jovem) | https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/selo/Pages/imposto-do-selo-indice.aspx |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `priceEur` | number | `> 0` | `250000` | Higher of purchase price or VPT in EUR (Continente HPP). |
| `isImtJovem` | boolean | `true` \| `false` | `false` | `true` if buyer age `<= 35` buying 1st HPP (exempt up to `€330,539`). |

### 3.2 Core Statutory Rules (2026 Continente HPP — OE 2026)
1. **Standard Continente HPP Brackets**:
   - `<= €106,346`: `0%`
   - `€106,346.01 – €145,470`: `2%` (parcela a abater `€2,126.92`)
   - `€145,470.01 – €198,347`: `5%` (deduct `€6,491.02`)
   - `€198,347.01 – €330,539`: `7%` (deduct `€10,457.96`)
   - `€330,539.01 – €660,982`: `8%` (deduct `€13,763.35`)
   - `€660,982.01 – €1,150,853`: **`6%` flat**
   - `> €1,150,853`: **`7.5%` flat**
2. **Stamp Duty (*Imposto do Selo*, Verba 1.1)**: **`0.8%`** of price.
3. **IMT Jovem (`<= 35`, 1st HPP)**: **`0%` IMT and `0%` IS** up to **`€330,539`**; on `€330,539.01 – €660,982`, **`8%` IMT** and **`0.8%` IS** apply only to `(priceEur - 330,539)`.

### 3.3 Exact Calculation Algorithm
```text
if isImtJovem and priceEur <= 330539:
  imtEur = 0; stampDutyEur = 0
else if isImtJovem and priceEur <= 660982:
  excess = priceEur - 330539
  imtEur = round2(excess * 0.08); stampDutyEur = round2(excess * 0.008)
else:
  imtEur = round2(continenteHppTable2026(priceEur))
  stampDutyEur = round2(priceEur * 0.008)
totalTaxEur = round2(imtEur + stampDutyEur)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Standard HPP €100,000 -> IMT €0.00, IS 0.8% €800.00, Total €800.00)**: `priceEur=100000, isImtJovem=false, imtEur=0, stampDutyEur=800, totalTaxEur=800` (S1, S2).
2. **Case 2 (Standard HPP €250,000 -> IMT 7%×250k - 10,457.96 = €7,042.04, IS €2,000.00, Total €9,042.04)**: `priceEur=250000, isImtJovem=false, imtEur=7042.04, stampDutyEur=2000, totalTaxEur=9042.04` (S1, S2).
3. **Case 3 (IMT Jovem €300,000 <= €330,539 -> IMT €0.00, IS €0.00, Total €0.00)**: `priceEur=300000, isImtJovem=true, imtEur=0, stampDutyEur=0, totalTaxEur=0` (S1, S2).
4. **Case 4 (IMT Jovem €400,000 -> excess €69,461: IMT 8% €5,556.88, IS 0.8% €555.69, Total €6,112.57)**: `priceEur=400000, isImtJovem=true, imtEur=5556.88, stampDutyEur=555.69, totalTaxEur=6112.57` (S1, S2).
5. **Case 5 (Standard HPP €800,000 -> 6% flat IMT €48,000.00, IS €6,400.00, Total €54,400.00)**: `priceEur=800000, isImtJovem=false, imtEur=48000, stampDutyEur=6400, totalTaxEur=54400` (S1, S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Independent R0 audit confirmed 2026 Continente HPP brackets (€106,346–€1,150,853), IMT Jovem (€330,539 exempt, 8% excess to €660,982), and 0.8% Stamp Duty match all 5 spot checks to the cent. | S1, S2 |
