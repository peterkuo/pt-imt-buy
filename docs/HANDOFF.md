# pt-imt-buy 接手紀錄

## v004 · Beta｜A 軌 `calculator-kit` 同位取代完成（2027-01-01）

- **架構換代**：已完成 `calculator-kit v1.1.0` 單一引擎同位取代（零功能閹割）：
  - `tools/calculator-kit/descriptor.json`（純 L1 JSON 描述檔：雙年度 `ruleSets` `pt-imt-2025` / `pt-imt-2026`、Continente + Açores/Madeira +25%、IMT Jovem / HPP / Secondary、0.8% Imposto do Selo、VPT 取大值、50% 共購分攤、`compare.cost`）
  - `tools/oracles/index.json`（17 筆獨立手算 / 法規書 Spot Checks Oracle + 7 組 R230 探針）
  - 編譯單庫自足產物：`calc-kit.js`、`calc-descriptor.js`、`tools/calculator-kit/calculator-kit.lock.json`、`tools/batch-profile.json`、`tools/batch-probes.mjs`
  - `calc.js` 改為薄相容轉接層（完全呼叫 `CalculatorKit.createCalculatorEngine(DESC)`，保留全部既有 `PtImtCalc` API 與歐式金額解析器 `parsePriceToCents`）
  - 基準封存：`v003` 原版 `calc.js` SHA256 `461A063382473889DACC1544C8EFF25E1ACDBBF738869394C232DB056D638F45` 封存於 `tools/calculator-kit/legacy-calc-baseline.cjs`
- **三方基準合併**：已安全 rebase 到 `origin/main` `v003`（`7b7135c`，保留 `history/v002.html` 與「？」內 `helpShareApp` 按鈕）並保留本機 `docs/LAW-SPEC.md`（`R0-VERIFIED`）。
- **順手修復**：
  - 修復 `origin/main` `v003` `helpShareApp` 引入之 `window.prompt()`（`stability-lint` `native-dialog-api` ERROR），改用既有 `copyTextWithFallback()` 且 `file:` 協定不洩漏本機路徑；歐洲葡文修正 `pt.shareApp` 為 `"Partilhar esta aplicação"`。
  - 修復桌機 `1280×800` 左欄 `.split-row` 過窄導致 `Mainland (Continente)` 爆框，以及 `#lawReviewBanner` 顯示時底部 `Print / A4 PDF` 與 `Export CSV` 被切半問題（現一屏全收盡）。
- **覆核日說明**：`LAW_META.reviewDue` 嚴守既有 `'2027-01-01'`（不因換代自動順延，比 `docs/LAW-SPEC.md` 的 `'2027-01-15'` 更嚴格）；2027-01-01 起依 R130 正常顯示 `#lawReviewBanner` 黃條並維持開放試算。
- **Parity Matrix**：2025/2026 雙年度（`preserved`）、Continente/Ilhas +25%（`preserved`）、IMT Jovem/HPP/Secondary 同列比較（`preserved`）、0.8% IS 與斷崖警示（`preserved`）、VPT 與 50% 共購（`preserved`）、嚴格歐分輸入拒負值（`preserved`）、`pt-imt-buy.state.v1`→`v2` 非破壞遷移與回退投影（`improved`）、`helpShareApp` 無 `prompt()`（`improved`）、桌機版面（`improved`）。
- **全套驗收（`v004`）**：
  - 三方對拍 `tools/calculator-kit/migration-differential.test.mjs`：**10,200 組**（舊引擎 × 新引擎 × 17 獨立 Oracle）**0 未決差異**、性質/變形/突變破壞測試與雙向遷移回退演練全綠。
  - `node --test tools/verify.mjs tools/amount.test.mjs tools/calculator-kit/migration-differential.test.mjs`：**26 / 26 通過**。
  - `node tools/verify-calc-app.mjs pt-imt-buy --require-law-spec --smoke`：**OK**（17 Oracles、7 R230 probes、`stability-lint --strict` **0 error / 0 warn**、`stability-smoke` **8/8 gates**）。
  - 雙端 CDP 真實截圖自評（桌機 `1280×800`、手機 `390×844`、橫向 `844×390`、離線 `offline.html`、A4 `@media print`）：零溢位，評審團 2.1 自評 **94 / 100**（0 P0 / 0 P1；含 R203 最短路徑）。
- **待辦**：每年 1 月依最新 Orçamento do Estado 更新 `descriptor.json` 新年度 `ruleSet`（2027）；實體主畫面與旋轉待實機；轉正前補齊 18 語 UI。

## v002 · Beta 房價解析與待實機

[驗收範圍](../tools/test-profile.json)。房價不再剝除負號；錯誤時撤下總額、比較、級距，停用分享、複製、列印和 CSV。重開仍須更正，快選可恢復。核對 v001 儲存數字與原始憑證。實體主畫面操作與旋轉待驗。

`node tools/prepare-preview.mjs`、`node --test tools/verify.mjs tools/amount.test.mjs`。22 測、嚴格掃描與煙霧八關通過。Chrome 桌機及手機模擬各 15 例與離線重開。仍待同版獨立複驗。

## 專案定位與目前狀態（2026-12-28）

- **產品名稱**：PT IMT & IMT Jovem Calc（中文：葡萄牙買房 IMT 與首購免稅）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，`data-region="PT"`（Portugal：Continente + Açores & Madeira）
- **目前版本**：`v001 · Beta`（`version.js` = `v001`；雙語 `[pt, en]`，不支援語系自動回退 `en`）
- **發布狀態**：**已完成本機驗證、評審團 2.1 雙端放行與乾淨本機 `git commit`，待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**（依 R181 單線解耦原則，本對話未執行 `gh repo create` 或 `git push`）。
- **評審團 2.1 分數**：**93 / 100**（Round 1：87/100 → 修繕列印隱藏橫幅、50% 共購印花稅標籤、手機標籤換行與 4 顆膠囊 → Round 2：93/100，零 P0/P1，通過放行）。

## 硬防線與自動化驗證紀錄

- `node tools/icons.mjs` + `node tools/prepare-preview.mjs`：已產生 `icons/app-{180,192,512}.png` 與 `offline.html`（`v001`）。
- `node --test tools/verify.mjs`：**20 / 20 通過**（含 `LAW_META`、`Date.UTC` `reviewDue` 檢查、2025/2026 IMT 級距與 IMT Jovem €324,058 / €330,539 / 超額 8% / 破頂失格 / 50% 共購 / Ilhas +25% / VPT 取大值 / 零尾差守恆、雙語回退、`offline.html` 白名單、18 語 `directory-names.json`、無孤兒控件）。
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs . --strict`：**0 error / 0 warning**。
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs .`：**8 / 8 關全綠**（`1280×800`、`390×844`、`844×390` 無溢位與遮擋；`desktop shRatio ≈ 1.02`、`mobile shRatio ≈ 1.37`、`<header>` = `44px`）。

## R040｜18 語系一句話自然簡介草稿（供 `webApps` 上架用）

- `en`: Calculate Portugal property IMT brackets, 0.8% Imposto do Selo, and 2025–2026 IMT Jovem first-home exemption offline (PT).
- `zh-TW`: 離線試算葡萄牙買房 IMT 累進稅率、0.8% 印花稅與 2025–2026 IMT Jovem 青年首購免稅（適用 PT）。
- `zh-CN`: 离线估算葡萄牙购房 IMT 累进税率、0.8% 印花税与 2025–2026 IMT Jovem 青年首套免税（适用 PT）。
- `ja`: ポルトガル不動産購入の IMT 累進税率・0.8% 印紙税・IMT Jovem 初回住宅免税をオフライン計算（PT）。
- `ko`: 포르투갈 주택 매수 시 IMT 누진세율, 0.8% 인지세 및 2025–2026 IMT Jovem 첫 주택 면세를 오프라인으로 계산합니다 (PT).
- `es`: Calcula sin conexión el IMT de compra en Portugal, el 0,8 % de Imposto do Selo y la exención IMT Jovem 2025–2026 (PT).
- `pt`: Simule offline o IMT, 0,8% de Imposto do Selo e a isenção IMT Jovem 2025–2026 na compra de casa em Portugal (PT).
- `fr`: Calculez hors ligne l'IMT immobilier au Portugal, le droit de timbre de 0,8 % et l'exonération IMT Jovem 2025–2026 (PT).
- `de`: Berechnet Portugals Grunderwerbsteuer IMT, 0,8 % Stempelsteuer und IMT-Jovem-Befreiung 2025–2026 offline (PT).
- `it`: Calcola offline l'IMT immobiliare in Portogallo, lo 0,8% di Imposto do Selo e l'esenzione IMT Jovem 2025–2026 (PT).
- `ru`: Офлайн-расчёт налога IMT при покупке жилья в Португалии, 0,8% гербового сбора и льготы IMT Jovem 2025–2026 (PT).
- `tr`: Portekiz konut alımında IMT dilimlerini, %0,8 damga vergisini ve 2025–2026 IMT Jovem muafiyetini çevrimdışı hesaplayın (PT).
- `ar`: احسب ضريبة شراء العقار IMT في البرتغال وضريبة الدمغة 0.8% وإعفاء IMT Jovem 2025–2026 دون إنترنت (PT).
- `hi`: पुर्तगाल में घर खरीदने पर IMT स्लैब, 0.8% स्टाम्प ड्यूटी और 2025–2026 IMT Jovem छूट की ऑफ़लाइन गणना करें (PT)।
- `bn`: পর্তুগালে বাড়ি কেনার IMT ধাপ, ০.৮% স্ট্যাম্প শুল্ক ও ২০২৫–২০২৬ IMT Jovem ছাড় অফলাইনে হিসাব করুন (PT)।
- `id`: Hitung IMT pembelian properti Portugal, bea meterai 0,8%, dan pembebasan IMT Jovem 2025–2026 secara offline (PT).
- `vi`: Tính ngoại tuyến thuế mua nhà IMT Bồ Đào Nha, thuế tem 0,8% và miễn thuế IMT Jovem 2025–2026 (PT).
- `th`: คำนวณภาษีซื้อบ้าน IMT โปรตุเกส อากรแสตมป์ 0.8% และสิทธิ์ยกเว้น IMT Jovem ปี 2025–2026 แบบออฟไลน์ (PT)

## 轉正式版（摘 `Beta`）待辦

1. 補齊全 18 語系 UI 文案並移除 `Beta` 標記。
2. 依 `docs/PERSONA-QA.md` 進行黑盒假人實機／瀏覽器驗收。
3. 每年 1 月葡萄牙 Orçamento do Estado 公布新 IMT 級距後，更新 `calc.js` 年表與 `LAW_META.reviewDue`。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T19:02:35.958Z
- **GitHub 儲存庫**：https://github.com/peterkuo/pt-imt-buy（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/pt-imt-buy/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs pt-imt-buy --sync --queue` 投遞至 `webApps` 待合批收錄。
