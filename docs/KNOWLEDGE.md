# pt-imt-buy 專案知識庫

> 最後壓縮日期：2026-12-28
> 本檔為 `pt-imt-buy` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 為葡萄牙購屋者（含 35 歲以下首購族與外籍買家）提供免連網、零廣告、精確到歐分的 IMT 累進級距、0.8% Imposto do Selo 與 IMT Jovem 免稅／部分課稅試算。

### 🏛️ 不可動憲法原則
- **法規地區鎖定 `PT`**：嚴格對齊葡萄牙 Autoridade Tributária (AT) CIMT 第 17 條與 TGIS 1.1（0.8%）；所有金額以整數歐分運算且明細列加總必等於總 IMT。
- **跨年度開放試算**：`LAW_META.reviewDue` 到期後顯示低調黃色警示條（`#lawReviewBanner`）提醒查對最新 Orçamento do Estado，但永不鎖死試算功能（R130）。
- **離線與隱私底線**：100% 本機試算，不要求帳號或上傳房價/VPT；外部導流僅保留「？」底部的 `#moreApps` 與 `#feedback`。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-27`：「真人比評審團更貴。減少真人的介入」——出廠前必先在 AI 內部完成硬防線全綠 ⇄ 獨立唯讀評審團 2.1（≥ 90 分且零 P0/P1）閉環。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-28`｜**2025 與 2026 雙年度級距並存**｜因本機日期已為 2026-12-28，IMT Jovem 免稅門檻在 OE 2025 為 `€324,058`（超額上限 `€648,022`），在 OE 2026 調升為 `€330,539`（超額上限 `€660,982`）。本機預設 `2026` 並保留一鍵切換 `2025`，兩年度及 Continente / Açores & Madeira（+25%）皆可即時核對；`LAW_META.reviewDue` 設為 `2027-01-01`。
- `2026-12-28`｜**IMT Jovem 斷崖效應（Cliff-edge）**｜超過 `€648,022`（2025）或 `€660,982`（2026）會「完全喪失」IMT Jovem 資格，改按標準 HPP 單一稅率（6% 或 7.5%）與全額 0.8% 印花稅計稅，而非僅多出的金額改稅率；介面已用紅色警示條明確提醒。
- `2026-12-28`｜**50% 共購規則（Compropriedade）**｜依 AT Ofício-Circulado 原則，兩人各持 50% 時先以「物件總價」分別依 IMT Jovem 與標準 HPP 計稅後再各取 50%，不可先將級距金額對半砍。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-28`｜**桌機雙欄 + 手機雙分頁共用 Hero 結果卡**｜利用 CSS Grid `grid-template-areas` 讓 `#panelHero` 在桌機位於右上、手機位於兩分頁頂端，零重複 DOM ID 且維持手機 `shRatio ≈ 1.37` 與桌機一屏收盡。

### 踩坑與解法（防重踩）
- `2026-12-28`｜**`@media screen { [hidden] }` 導致列印漏出 `#lawReviewBanner[hidden]`**｜若 App 未使用 `[hidden]` 隱藏列印專用面板，應維持全域 `[hidden] { display: none !important; }`（或於 `@media print` 補宣告），避免隱藏中的跨年度黃條被印進 A4 PDF。`[promote:global]`
- `2026-12-28`｜**50% 共購時明細表 Imposto do Selo 誤標 Exempt**｜`isLabel` 判斷須同時檢查 `res.jovemStatus === 'exempt' && state.jovemShare === 100`，否則另一半標準買方應繳之 0.8% 印花稅會被誤標為 Exempt。

### 🚫 故意不做／已否決方案（Anti-Patterns）
- `2026-12-28`｜不做房貸印花稅（0.6% crédito habitação）或公證／登記費雜項估算，避免偏離房產移轉稅核心而稀釋 80/20 版面。

## 📥 第四層：近期討論收件區（待壓縮）

- `2027-01-01`｜**A 軌 `calculator-kit v1.1.0` 同位取代 (`v004`)**：`calc.js` 已改為薄轉接層呼叫 `CalculatorKit.createCalculatorEngine(CalculatorDescriptor)`（單一引擎，10,200 組對拍 0 未決差異）；雙年度切換透過 `ruleSets` 半開區間 `evaluationDate`（`2025-06-01` / `2026-06-01`）選版。`LAW_META.reviewDue` 保留較嚴格的 `'2027-01-01'`（不隨換代順延至 `LAW-SPEC.md` 的 `'2027-01-15'`）。
- `2027-01-01`｜**`history.mjs` 儲存隔離踩坑**：將 `localStorage` 物件直接當參數傳進 helper 函式會觸發 `Review storage isolation`；必須傳遞僅含 `getItem/setItem/removeItem` 且各包 `try/catch` 的 adapter 物件（同時滿足 `stability-lint` `unguarded-storage-write` 與 `history.mjs` 前綴改寫）。
- `2027-01-01`｜**`origin/main` `v003` `helpShareApp` 回退防雷**：`help-share-batch` 新增的 `helpShareApp` 內含 `window.prompt()`（`native-dialog-api` ERROR）且 `pt.shareApp` 誤用巴西葡文，已改用 `copyTextWithFallback()`、歐洲葡文及 `file:` 固定網址。

## 領域與參考關係

```knowledge-links
{"app":"pt-imt-buy","domain":"葡萄牙購屋費用試算","families":["docs/KNOWLEDGE-CALC-FINANCE.md"],"links":[]}
```

v002。房價與選填 VPT 以整數歐分處理。拒絕負值、超限或含糊分組。逗號或點後一至兩位可當小數，千分組用空格，完整混合格式亦可。跨欄與重開保留停算狀態。年度、稅率及級距未改。v001 已移除符號的存量資料無法自動辨別，請依原始金額核對。
