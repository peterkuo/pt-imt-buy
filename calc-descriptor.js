'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "pt-imt-buy",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "D",
    "E"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "PT",
    "jurisdiction": "PT",
    "taxYear": "2025-2026",
    "effectiveFrom": "2025-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "Autoridade Tributária e Aduaneira (AT)",
    "officialUrl": "https://info.portaldasfinancas.gov.pt/pt/informacao_fiscal/codigos_tributarios/cimt/Pages/codigo-do-imt-indice.aspx",
    "checkedAt": "2026-12-31",
    "timeZone": "Europe/Lisbon",
    "sources": [
      "S1: Código do IMT (Art. 17.º — Tabelas IMT Continente HPP 2025/2026 & IMT Jovem até €324.058 / €330.539)",
      "S2: Código do Imposto do Selo (Verba 1.1 TGIS — 0,8 % aquisição onerosa de imóveis; isenção IMT Jovem DL n.º 48-A/2024)",
      "Lei n.º 21/90 (Açores & Madeira +25% bracket limits rounded to nearest EUR)"
    ],
    "exclusions": [
      "Mortgage stamp duty (0.6% crédito habitação) and notary/registration fees excluded",
      "Municipal exemptions (e.g., ARU) not included"
    ],
    "assumptions": [
      "All calculations run in integer Euro cents (BigInt) with HALF_UP rounding",
      "50/50 co-buyer split computes full property tax under IMT Jovem and Standard HPP then halves each component"
    ]
  },
  "ruleSets": [
    {
      "id": "pt-imt-2025",
      "from": "2025-01-01",
      "toExclusive": "2026-01-01",
      "paramsRef": "pt2025"
    },
    {
      "id": "pt-imt-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "pt2026"
    }
  ],
  "format": {
    "currency": "EUR",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "priceEur",
      "type": "money",
      "min": "0",
      "max": "5000000000",
      "default": "300000",
      "allowGrouping": true,
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "vptEur",
      "type": "money",
      "min": "0",
      "max": "5000000000",
      "default": "0",
      "emptyValue": "0",
      "allowGrouping": true,
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": false
    },
    {
      "id": "territory",
      "type": "enum",
      "options": [
        "continente",
        "ilhas"
      ],
      "default": "continente",
      "privacy": "public",
      "required": true
    },
    {
      "id": "buyerRegime",
      "type": "enum",
      "options": [
        "jovem",
        "hpp",
        "secondary"
      ],
      "default": "jovem",
      "privacy": "public",
      "required": true
    },
    {
      "id": "jovemShare",
      "type": "enum",
      "options": [
        "100",
        "50"
      ],
      "default": "100",
      "privacy": "public",
      "required": true
    }
  ],
  "params": {
    "pt2025": {
      "sourceNote": "OE 2025 · Ofício-Circulado n.º 40128/2025",
      "isRateBps": "80",
      "jovemExcessRateBps": "800",
      "continente": {
        "jovemFullCapCents": "32405800",
        "jovemPartialCapCents": "64802200",
        "hppFlatStartCents": "64802200",
        "secFlatStartCents": "62150100",
        "hppProgTiers": [
          {
            "upTo": "104261",
            "rateNum": "0"
          },
          {
            "upTo": "142618",
            "rateNum": "200"
          },
          {
            "upTo": "194458",
            "rateNum": "500"
          },
          {
            "upTo": "324058",
            "rateNum": "700"
          },
          {
            "upTo": null,
            "rateNum": "800"
          }
        ],
        "hppWholeTiers": [
          {
            "upTo": "1128287",
            "rateNum": "600"
          },
          {
            "upTo": null,
            "rateNum": "750"
          }
        ],
        "secProgTiers": [
          {
            "upTo": "104261",
            "rateNum": "100"
          },
          {
            "upTo": "142618",
            "rateNum": "200"
          },
          {
            "upTo": "194458",
            "rateNum": "500"
          },
          {
            "upTo": "324058",
            "rateNum": "700"
          },
          {
            "upTo": null,
            "rateNum": "800"
          }
        ],
        "secWholeTiers": [
          {
            "upTo": "1128287",
            "rateNum": "600"
          },
          {
            "upTo": null,
            "rateNum": "750"
          }
        ]
      },
      "ilhas": {
        "jovemFullCapCents": "40507300",
        "jovemPartialCapCents": "81002800",
        "hppFlatStartCents": "81002800",
        "secFlatStartCents": "77687600",
        "hppProgTiers": [
          {
            "upTo": "130326",
            "rateNum": "0"
          },
          {
            "upTo": "178273",
            "rateNum": "200"
          },
          {
            "upTo": "243073",
            "rateNum": "500"
          },
          {
            "upTo": "405073",
            "rateNum": "700"
          },
          {
            "upTo": null,
            "rateNum": "800"
          }
        ],
        "hppWholeTiers": [
          {
            "upTo": "1410359",
            "rateNum": "600"
          },
          {
            "upTo": null,
            "rateNum": "750"
          }
        ],
        "secProgTiers": [
          {
            "upTo": "130326",
            "rateNum": "100"
          },
          {
            "upTo": "178273",
            "rateNum": "200"
          },
          {
            "upTo": "243073",
            "rateNum": "500"
          },
          {
            "upTo": "405073",
            "rateNum": "700"
          },
          {
            "upTo": null,
            "rateNum": "800"
          }
        ],
        "secWholeTiers": [
          {
            "upTo": "1410359",
            "rateNum": "600"
          },
          {
            "upTo": null,
            "rateNum": "750"
          }
        ]
      }
    },
    "pt2026": {
      "sourceNote": "OE 2026 · Portal das Finanças",
      "isRateBps": "80",
      "jovemExcessRateBps": "800",
      "continente": {
        "jovemFullCapCents": "33053900",
        "jovemPartialCapCents": "66098200",
        "hppFlatStartCents": "66098200",
        "secFlatStartCents": "63393100",
        "hppProgTiers": [
          {
            "upTo": "106346",
            "rateNum": "0"
          },
          {
            "upTo": "145470",
            "rateNum": "200"
          },
          {
            "upTo": "198347",
            "rateNum": "500"
          },
          {
            "upTo": "330539",
            "rateNum": "700"
          },
          {
            "upTo": null,
            "rateNum": "800"
          }
        ],
        "hppWholeTiers": [
          {
            "upTo": "1150853",
            "rateNum": "600"
          },
          {
            "upTo": null,
            "rateNum": "750"
          }
        ],
        "secProgTiers": [
          {
            "upTo": "106346",
            "rateNum": "100"
          },
          {
            "upTo": "145470",
            "rateNum": "200"
          },
          {
            "upTo": "198347",
            "rateNum": "500"
          },
          {
            "upTo": "330539",
            "rateNum": "700"
          },
          {
            "upTo": null,
            "rateNum": "800"
          }
        ],
        "secWholeTiers": [
          {
            "upTo": "1150853",
            "rateNum": "600"
          },
          {
            "upTo": null,
            "rateNum": "750"
          }
        ]
      },
      "ilhas": {
        "jovemFullCapCents": "41317400",
        "jovemPartialCapCents": "82622800",
        "hppFlatStartCents": "82622800",
        "secFlatStartCents": "79241400",
        "hppProgTiers": [
          {
            "upTo": "132933",
            "rateNum": "0"
          },
          {
            "upTo": "181838",
            "rateNum": "200"
          },
          {
            "upTo": "247934",
            "rateNum": "500"
          },
          {
            "upTo": "413174",
            "rateNum": "700"
          },
          {
            "upTo": null,
            "rateNum": "800"
          }
        ],
        "hppWholeTiers": [
          {
            "upTo": "1438566",
            "rateNum": "600"
          },
          {
            "upTo": null,
            "rateNum": "750"
          }
        ],
        "secProgTiers": [
          {
            "upTo": "132933",
            "rateNum": "100"
          },
          {
            "upTo": "181838",
            "rateNum": "200"
          },
          {
            "upTo": "247934",
            "rateNum": "500"
          },
          {
            "upTo": "413174",
            "rateNum": "700"
          },
          {
            "upTo": null,
            "rateNum": "800"
          }
        ],
        "secWholeTiers": [
          {
            "upTo": "1438566",
            "rateNum": "600"
          },
          {
            "upTo": null,
            "rateNum": "750"
          }
        ]
      }
    }
  },
  "nodes": [
    {
      "id": "isIlhas",
      "op": "logic.eq",
      "args": [
        "$in.territory",
        {
          "literal": "ilhas"
        }
      ]
    },
    {
      "id": "isRegimeJovem",
      "op": "logic.eq",
      "args": [
        "$in.buyerRegime",
        {
          "literal": "jovem"
        }
      ]
    },
    {
      "id": "isRegimeSec",
      "op": "logic.eq",
      "args": [
        "$in.buyerRegime",
        {
          "literal": "secondary"
        }
      ]
    },
    {
      "id": "isHalfShare",
      "op": "logic.eq",
      "args": [
        "$in.jovemShare",
        {
          "literal": "50"
        }
      ]
    },
    {
      "id": "taxableBaseCents",
      "op": "math.max",
      "args": [
        "$in.priceEur",
        "$in.vptEur"
      ]
    },
    {
      "id": "hasPositiveVpt",
      "op": "logic.gt",
      "args": [
        "$in.vptEur",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "vptAbovePrice",
      "op": "logic.gt",
      "args": [
        "$in.vptEur",
        "$in.priceEur"
      ]
    },
    {
      "id": "vptApplied",
      "op": "logic.and",
      "args": [
        "$n.hasPositiveVpt",
        "$n.vptAbovePrice"
      ]
    },
    {
      "id": "jovemFullCapCents",
      "op": "logic.if",
      "args": [
        "$n.isIlhas",
        "$p.ilhas.jovemFullCapCents",
        "$p.continente.jovemFullCapCents"
      ]
    },
    {
      "id": "jovemPartialCapCents",
      "op": "logic.if",
      "args": [
        "$n.isIlhas",
        "$p.ilhas.jovemPartialCapCents",
        "$p.continente.jovemPartialCapCents"
      ]
    },
    {
      "id": "hppFlatStartCents",
      "op": "logic.if",
      "args": [
        "$n.isIlhas",
        "$p.ilhas.hppFlatStartCents",
        "$p.continente.hppFlatStartCents"
      ]
    },
    {
      "id": "secFlatStartCents",
      "op": "logic.if",
      "args": [
        "$n.isIlhas",
        "$p.ilhas.secFlatStartCents",
        "$p.continente.secFlatStartCents"
      ]
    },
    {
      "id": "hppProgC",
      "op": "tier.progressive",
      "args": [
        "$n.taxableBaseCents",
        "$p.continente.hppProgTiers"
      ],
      "thresholdScale": {
        "int": "100"
      },
      "rateDenominator": "10000",
      "roundAt": "total",
      "rounding": "HALF_UP"
    },
    {
      "id": "hppProgI",
      "op": "tier.progressive",
      "args": [
        "$n.taxableBaseCents",
        "$p.ilhas.hppProgTiers"
      ],
      "thresholdScale": {
        "int": "100"
      },
      "rateDenominator": "10000",
      "roundAt": "total",
      "rounding": "HALF_UP"
    },
    {
      "id": "hppWholeC",
      "op": "tier.whole",
      "args": [
        "$n.taxableBaseCents",
        "$p.continente.hppWholeTiers"
      ],
      "thresholdScale": {
        "int": "100"
      },
      "rateDenominator": "10000",
      "rounding": "HALF_UP"
    },
    {
      "id": "hppWholeI",
      "op": "tier.whole",
      "args": [
        "$n.taxableBaseCents",
        "$p.ilhas.hppWholeTiers"
      ],
      "thresholdScale": {
        "int": "100"
      },
      "rateDenominator": "10000",
      "rounding": "HALF_UP"
    },
    {
      "id": "hppIsFlat",
      "op": "logic.gt",
      "args": [
        "$n.taxableBaseCents",
        "$n.hppFlatStartCents"
      ]
    },
    {
      "id": "hppProgImt",
      "op": "logic.if",
      "args": [
        "$n.isIlhas",
        "$n.hppProgI",
        "$n.hppProgC"
      ]
    },
    {
      "id": "hppWholeImt",
      "op": "logic.if",
      "args": [
        "$n.isIlhas",
        "$n.hppWholeI",
        "$n.hppWholeC"
      ]
    },
    {
      "id": "hppImtCents",
      "op": "logic.if",
      "args": [
        "$n.hppIsFlat",
        "$n.hppWholeImt",
        "$n.hppProgImt"
      ]
    },
    {
      "id": "hppProgMarg",
      "op": "logic.if",
      "args": [
        "$n.isIlhas",
        "$n.hppProgI.marginalRateNum",
        "$n.hppProgC.marginalRateNum"
      ]
    },
    {
      "id": "hppWholeMarg",
      "op": "logic.if",
      "args": [
        "$n.isIlhas",
        "$n.hppWholeI.marginalRateNum",
        "$n.hppWholeC.marginalRateNum"
      ]
    },
    {
      "id": "hppMarginalBps",
      "op": "logic.if",
      "args": [
        "$n.hppIsFlat",
        "$n.hppWholeMarg",
        "$n.hppProgMarg"
      ]
    },
    {
      "id": "hppProgRows",
      "op": "logic.if",
      "args": [
        "$n.isIlhas",
        "$n.hppProgI.breakdown",
        "$n.hppProgC.breakdown"
      ]
    },
    {
      "id": "hppWholeRows",
      "op": "logic.if",
      "args": [
        "$n.isIlhas",
        "$n.hppWholeI.breakdown",
        "$n.hppWholeC.breakdown"
      ]
    },
    {
      "id": "hppRows",
      "op": "logic.if",
      "args": [
        "$n.hppIsFlat",
        "$n.hppWholeRows",
        "$n.hppProgRows"
      ]
    },
    {
      "id": "secProgC",
      "op": "tier.progressive",
      "args": [
        "$n.taxableBaseCents",
        "$p.continente.secProgTiers"
      ],
      "thresholdScale": {
        "int": "100"
      },
      "rateDenominator": "10000",
      "roundAt": "total",
      "rounding": "HALF_UP"
    },
    {
      "id": "secProgI",
      "op": "tier.progressive",
      "args": [
        "$n.taxableBaseCents",
        "$p.ilhas.secProgTiers"
      ],
      "thresholdScale": {
        "int": "100"
      },
      "rateDenominator": "10000",
      "roundAt": "total",
      "rounding": "HALF_UP"
    },
    {
      "id": "secWholeC",
      "op": "tier.whole",
      "args": [
        "$n.taxableBaseCents",
        "$p.continente.secWholeTiers"
      ],
      "thresholdScale": {
        "int": "100"
      },
      "rateDenominator": "10000",
      "rounding": "HALF_UP"
    },
    {
      "id": "secWholeI",
      "op": "tier.whole",
      "args": [
        "$n.taxableBaseCents",
        "$p.ilhas.secWholeTiers"
      ],
      "thresholdScale": {
        "int": "100"
      },
      "rateDenominator": "10000",
      "rounding": "HALF_UP"
    },
    {
      "id": "secIsFlat",
      "op": "logic.gt",
      "args": [
        "$n.taxableBaseCents",
        "$n.secFlatStartCents"
      ]
    },
    {
      "id": "secProgImt",
      "op": "logic.if",
      "args": [
        "$n.isIlhas",
        "$n.secProgI",
        "$n.secProgC"
      ]
    },
    {
      "id": "secWholeImt",
      "op": "logic.if",
      "args": [
        "$n.isIlhas",
        "$n.secWholeI",
        "$n.secWholeC"
      ]
    },
    {
      "id": "secImtCents",
      "op": "logic.if",
      "args": [
        "$n.secIsFlat",
        "$n.secWholeImt",
        "$n.secProgImt"
      ]
    },
    {
      "id": "secProgMarg",
      "op": "logic.if",
      "args": [
        "$n.isIlhas",
        "$n.secProgI.marginalRateNum",
        "$n.secProgC.marginalRateNum"
      ]
    },
    {
      "id": "secWholeMarg",
      "op": "logic.if",
      "args": [
        "$n.isIlhas",
        "$n.secWholeI.marginalRateNum",
        "$n.secWholeC.marginalRateNum"
      ]
    },
    {
      "id": "secMarginalBps",
      "op": "logic.if",
      "args": [
        "$n.secIsFlat",
        "$n.secWholeMarg",
        "$n.secProgMarg"
      ]
    },
    {
      "id": "secProgRows",
      "op": "logic.if",
      "args": [
        "$n.isIlhas",
        "$n.secProgI.breakdown",
        "$n.secProgC.breakdown"
      ]
    },
    {
      "id": "secWholeRows",
      "op": "logic.if",
      "args": [
        "$n.isIlhas",
        "$n.secWholeI.breakdown",
        "$n.secWholeC.breakdown"
      ]
    },
    {
      "id": "secRows",
      "op": "logic.if",
      "args": [
        "$n.secIsFlat",
        "$n.secWholeRows",
        "$n.secProgRows"
      ]
    },
    {
      "id": "fullIsCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.taxableBaseCents",
        "$p.isRateBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "hppTotalTaxCents",
      "op": "math.add",
      "args": [
        "$n.hppImtCents",
        "$n.fullIsCents"
      ]
    },
    {
      "id": "secTotalTaxCents",
      "op": "math.add",
      "args": [
        "$n.secImtCents",
        "$n.fullIsCents"
      ]
    },
    {
      "id": "jovemIsExempt",
      "op": "logic.lte",
      "args": [
        "$n.taxableBaseCents",
        "$n.jovemFullCapCents"
      ]
    },
    {
      "id": "jovemWithinPartial",
      "op": "logic.lte",
      "args": [
        "$n.taxableBaseCents",
        "$n.jovemPartialCapCents"
      ]
    },
    {
      "id": "jovemExcessRaw",
      "op": "math.sub",
      "args": [
        "$n.taxableBaseCents",
        "$n.jovemFullCapCents"
      ]
    },
    {
      "id": "jovemExcessCents",
      "op": "math.max",
      "args": [
        "$n.jovemExcessRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "jovemPartialImt",
      "op": "math.mulDivRound",
      "args": [
        "$n.jovemExcessCents",
        "$p.jovemExcessRateBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "jovemPartialIs",
      "op": "math.mulDivRound",
      "args": [
        "$n.jovemExcessCents",
        "$p.isRateBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "jovemNonExemptStatus",
      "op": "logic.if",
      "args": [
        "$n.jovemWithinPartial",
        {
          "literal": "partial"
        },
        {
          "literal": "lost"
        }
      ]
    },
    {
      "id": "jovemSingleStatus",
      "op": "logic.if",
      "args": [
        "$n.jovemIsExempt",
        {
          "literal": "exempt"
        },
        "$n.jovemNonExemptStatus"
      ]
    },
    {
      "id": "jovemNonExemptImt",
      "op": "logic.if",
      "args": [
        "$n.jovemWithinPartial",
        "$n.jovemPartialImt",
        "$n.hppImtCents"
      ]
    },
    {
      "id": "jovemImtCents",
      "op": "logic.if",
      "args": [
        "$n.jovemIsExempt",
        {
          "int": "0"
        },
        "$n.jovemNonExemptImt"
      ]
    },
    {
      "id": "jovemNonExemptIs",
      "op": "logic.if",
      "args": [
        "$n.jovemWithinPartial",
        "$n.jovemPartialIs",
        "$n.fullIsCents"
      ]
    },
    {
      "id": "jovemIsCents",
      "op": "logic.if",
      "args": [
        "$n.jovemIsExempt",
        {
          "int": "0"
        },
        "$n.jovemNonExemptIs"
      ]
    },
    {
      "id": "jovemNonExemptIsBase",
      "op": "logic.if",
      "args": [
        "$n.jovemWithinPartial",
        "$n.jovemExcessCents",
        "$n.taxableBaseCents"
      ]
    },
    {
      "id": "jovemIsBaseCents",
      "op": "logic.if",
      "args": [
        "$n.jovemIsExempt",
        {
          "int": "0"
        },
        "$n.jovemNonExemptIsBase"
      ]
    },
    {
      "id": "jovemNonExemptMarg",
      "op": "logic.if",
      "args": [
        "$n.jovemWithinPartial",
        "$p.jovemExcessRateBps",
        "$n.hppMarginalBps"
      ]
    },
    {
      "id": "jovemMarginalBps",
      "op": "logic.if",
      "args": [
        "$n.jovemIsExempt",
        {
          "int": "0"
        },
        "$n.jovemNonExemptMarg"
      ]
    },
    {
      "id": "jovemTotalTaxCents",
      "op": "math.add",
      "args": [
        "$n.jovemImtCents",
        "$n.jovemIsCents"
      ]
    },
    {
      "id": "halfJImt",
      "op": "math.divRound",
      "args": [
        "$n.jovemImtCents",
        {
          "int": "2"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "halfHImt",
      "op": "math.divRound",
      "args": [
        "$n.hppImtCents",
        {
          "int": "2"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "halfImtCents",
      "op": "math.add",
      "args": [
        "$n.halfJImt",
        "$n.halfHImt"
      ]
    },
    {
      "id": "halfJIs",
      "op": "math.divRound",
      "args": [
        "$n.jovemIsCents",
        {
          "int": "2"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "halfHIs",
      "op": "math.divRound",
      "args": [
        "$n.fullIsCents",
        {
          "int": "2"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "halfIsCents",
      "op": "math.add",
      "args": [
        "$n.halfJIs",
        "$n.halfHIs"
      ]
    },
    {
      "id": "halfIsBaseSum",
      "op": "math.add",
      "args": [
        "$n.jovemIsBaseCents",
        "$n.taxableBaseCents"
      ]
    },
    {
      "id": "halfIsBaseCents",
      "op": "math.divRound",
      "args": [
        "$n.halfIsBaseSum",
        {
          "int": "2"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "halfMarginalBps",
      "op": "math.max",
      "args": [
        "$n.jovemMarginalBps",
        "$n.hppMarginalBps"
      ]
    },
    {
      "id": "useHalfSplit",
      "op": "logic.and",
      "args": [
        "$n.isHalfShare",
        "$n.jovemWithinPartial"
      ]
    },
    {
      "id": "selJovemImt",
      "op": "logic.if",
      "args": [
        "$n.useHalfSplit",
        "$n.halfImtCents",
        "$n.jovemImtCents"
      ]
    },
    {
      "id": "selJovemIs",
      "op": "logic.if",
      "args": [
        "$n.useHalfSplit",
        "$n.halfIsCents",
        "$n.jovemIsCents"
      ]
    },
    {
      "id": "selJovemIsBase",
      "op": "logic.if",
      "args": [
        "$n.useHalfSplit",
        "$n.halfIsBaseCents",
        "$n.jovemIsBaseCents"
      ]
    },
    {
      "id": "selJovemMarg",
      "op": "logic.if",
      "args": [
        "$n.useHalfSplit",
        "$n.halfMarginalBps",
        "$n.jovemMarginalBps"
      ]
    },
    {
      "id": "stdImt",
      "op": "logic.if",
      "args": [
        "$n.isRegimeSec",
        "$n.secImtCents",
        "$n.hppImtCents"
      ]
    },
    {
      "id": "imtCents",
      "op": "logic.if",
      "args": [
        "$n.isRegimeJovem",
        "$n.selJovemImt",
        "$n.stdImt"
      ]
    },
    {
      "id": "isCents",
      "op": "logic.if",
      "args": [
        "$n.isRegimeJovem",
        "$n.selJovemIs",
        "$n.fullIsCents"
      ]
    },
    {
      "id": "isTaxableBaseCents",
      "op": "logic.if",
      "args": [
        "$n.isRegimeJovem",
        "$n.selJovemIsBase",
        "$n.taxableBaseCents"
      ]
    },
    {
      "id": "stdMarg",
      "op": "logic.if",
      "args": [
        "$n.isRegimeSec",
        "$n.secMarginalBps",
        "$n.hppMarginalBps"
      ]
    },
    {
      "id": "marginalBps",
      "op": "logic.if",
      "args": [
        "$n.isRegimeJovem",
        "$n.selJovemMarg",
        "$n.stdMarg"
      ]
    },
    {
      "id": "jovemStatus",
      "op": "logic.if",
      "args": [
        "$n.isRegimeJovem",
        "$n.jovemSingleStatus",
        {
          "literal": "na"
        }
      ]
    },
    {
      "id": "totalTaxCents",
      "op": "math.add",
      "args": [
        "$n.imtCents",
        "$n.isCents"
      ]
    },
    {
      "id": "totalOutlayCents",
      "op": "math.add",
      "args": [
        "$in.priceEur",
        "$n.totalTaxCents"
      ]
    },
    {
      "id": "savingsRaw",
      "op": "math.sub",
      "args": [
        "$n.hppTotalTaxCents",
        "$n.totalTaxCents"
      ]
    },
    {
      "id": "savingsVsHppCents",
      "op": "math.max",
      "args": [
        "$n.savingsRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "regimeComparison",
      "op": "compare.cost",
      "planIds": [
        "jovem",
        "hpp",
        "secondary"
      ],
      "args": [
        "$n.jovemTotalTaxCents",
        "$n.hppTotalTaxCents",
        "$n.secTotalTaxCents"
      ]
    }
  ],
  "outputs": [
    {
      "id": "taxableBaseCents",
      "ref": "$n.taxableBaseCents",
      "type": "money"
    },
    {
      "id": "vptApplied",
      "ref": "$n.vptApplied",
      "type": "boolean"
    },
    {
      "id": "jovemFullCapCents",
      "ref": "$n.jovemFullCapCents",
      "type": "money"
    },
    {
      "id": "jovemPartialCapCents",
      "ref": "$n.jovemPartialCapCents",
      "type": "money"
    },
    {
      "id": "jovemStatus",
      "ref": "$n.jovemStatus",
      "type": "text"
    },
    {
      "id": "imtCents",
      "ref": "$n.imtCents",
      "type": "money"
    },
    {
      "id": "isCents",
      "ref": "$n.isCents",
      "type": "money"
    },
    {
      "id": "isTaxableBaseCents",
      "ref": "$n.isTaxableBaseCents",
      "type": "money"
    },
    {
      "id": "totalTaxCents",
      "ref": "$n.totalTaxCents",
      "type": "money"
    },
    {
      "id": "totalOutlayCents",
      "ref": "$n.totalOutlayCents",
      "type": "money"
    },
    {
      "id": "savingsVsHppCents",
      "ref": "$n.savingsVsHppCents",
      "type": "money"
    },
    {
      "id": "marginalBps",
      "ref": "$n.marginalBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "hppIsFlat",
      "ref": "$n.hppIsFlat",
      "type": "boolean"
    },
    {
      "id": "secIsFlat",
      "ref": "$n.secIsFlat",
      "type": "boolean"
    },
    {
      "id": "hppImtCents",
      "ref": "$n.hppImtCents",
      "type": "money"
    },
    {
      "id": "hppIsCents",
      "ref": "$n.fullIsCents",
      "type": "money"
    },
    {
      "id": "hppTotalTaxCents",
      "ref": "$n.hppTotalTaxCents",
      "type": "money"
    },
    {
      "id": "hppMarginalBps",
      "ref": "$n.hppMarginalBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "hppRows",
      "ref": "$n.hppRows",
      "type": "json"
    },
    {
      "id": "secImtCents",
      "ref": "$n.secImtCents",
      "type": "money"
    },
    {
      "id": "secIsCents",
      "ref": "$n.fullIsCents",
      "type": "money"
    },
    {
      "id": "secTotalTaxCents",
      "ref": "$n.secTotalTaxCents",
      "type": "money"
    },
    {
      "id": "secMarginalBps",
      "ref": "$n.secMarginalBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "secRows",
      "ref": "$n.secRows",
      "type": "json"
    },
    {
      "id": "jovemImtCents",
      "ref": "$n.jovemImtCents",
      "type": "money"
    },
    {
      "id": "jovemIsCents",
      "ref": "$n.jovemIsCents",
      "type": "money"
    },
    {
      "id": "jovemIsBaseCents",
      "ref": "$n.jovemIsBaseCents",
      "type": "money"
    },
    {
      "id": "jovemTotalTaxCents",
      "ref": "$n.jovemTotalTaxCents",
      "type": "money"
    },
    {
      "id": "jovemMarginalBps",
      "ref": "$n.jovemMarginalBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "regimeComparison",
      "ref": "$n.regimeComparison",
      "type": "json"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "kpi",
        "refs": [
          "totalTaxCents",
          "imtCents",
          "isCents",
          "totalOutlayCents"
        ]
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "advanced"
      },
      {
        "type": "compare"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "calc",
      "details"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "PT-IMT-2026-STD-HPP-100K",
      "PT-IMT-2026-STD-HPP-250K",
      "PT-IMT-2026-JOVEM-300K-EXEMPT",
      "PT-IMT-2026-JOVEM-400K-PARTIAL",
      "PT-IMT-2026-STD-HPP-800K-FLAT6",
      "PT-IMT-2026-JOVEM-700K-LOST",
      "PT-IMT-2026-JOVEM-CAP-EDGE-330540-51",
      "PT-IMT-2026-JOVEM-HALF-300K",
      "PT-IMT-2025-JOVEM-324058-EXEMPT",
      "PT-IMT-2025-HPP-324058"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "comparison",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
