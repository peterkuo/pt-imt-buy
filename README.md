# PT IMT & IMT Jovem Calc

Enter prices as digits or space-separated groups with up to two decimal places, such as `450 000,50`. Check figures saved by v001 against the original documents, as that version could drop a minus sign.

Offline calculator for **Portugal (PT)** residential property purchase taxes: progressive **IMT** (*Imposto Municipal sobre as Transmissões Onerosas de Imóveis*, CIMT Art. 17.º), **0.8% Imposto do Selo** (Verba 1.1 TGIS), and **2025–2026 IMT Jovem** (≤ 35 first-home exemption up to **€324,058** in 2025 / **€330,539** in 2026).

> **Region Notice (`data-region="PT"`):** Designed exclusively for property purchases in Portugal (Mainland Continente & Autonomous Regions of Açores and Madeira, +25% bracket limits under Lei n.º 21/90). Local estimate only — not formal legal, tax, or notarial advice.

## Features

- **2025 & 2026 Portuguese State Budget Tables**: Switch between OE 2025 (`Ofício-Circulado n.º 40128/2025`, IMT Jovem cap €324,058) and OE 2026 (IMT Jovem cap €330,539).
- **Mainland & Islands**: Toggle Continente vs. Açores & Madeira (+25% statutory threshold uplift).
- **Three Buyer Regimes**:
  - **IMT Jovem (≤ 35, 1st HPP)**: 100% IMT and 0.8% Stamp Duty exemption up to the cap; 8% marginal IMT + 0.8% Stamp Duty on the excess up to €648,022 (2025) / €660,982 (2026); standard HPP flat rate above the upper cap.
  - **Standard Primary Home (HPP)**: Progressive 0%–8% brackets with deduction parcel (*parcela a abater*), transitioning to 6% / 7.5% flat rates.
  - **Secondary / Rental Home**: Progressive 1%–8% brackets + 0.8% Stamp Duty.
- **Optional VPT & 50% Co-Buyer Split**: Collapsed optional inputs for *Valor Patrimonial Tributário* (`max(Price, VPT)`) and 50/50 joint purchase with one eligible IMT Jovem buyer.
- **Integer-Cent Precision & Exports**: Zero-cent slice reconciliation, side-by-side 3-regime comparison, shareable `#fragment` link, clipboard summary, UTF-8 BOM CSV export, and clean A4 print layout.
- **Bilingual (`pt` / `en`) & 100% Offline**: Runs entirely client-side with zero uploads or external dependencies.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/pt-imt-buy/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. Both modes can use their last complete copy offline.

With the page focused, use Ctrl+S, ⌘S or **? → Download offline HTML** to save a standalone portable HTML file (`offline.html`).

For iPhone and iPad, use Safari’s Share menu and Add to Home Screen. For Android phones and tablets, open Chrome’s menu and choose Install or Add to Home screen.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

Public directory: [TaiOne Web Apps](https://peterkuo.github.io/webApps/)

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
