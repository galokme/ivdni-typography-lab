# IVDNI Atelier — TYPO-003 最终字体校准

[最终报告](FINAL-CALIBRATION.md) · [20 张截图与实绘清单](evidence/typo-003/README.md) · [独立运行](START-HERE.md) · [生产候选](distribution/manifest.json)

本分支用于 Owner 审阅；下方为阶段 001/002 的历史文档。

---

# IVDNI Atelier — Typography Selection Lab

Independent local comparison environment for `TYPO-001`. This folder is intentionally separate from `D:\IVDNI-DESKTOP-LAB` and does not modify Atelier.

## Start

```powershell
cd D:\Manus-Lab\IVDNI-TYPO-001
npm install
npm run inspect:fonts
npm run build
npm run dev
```

Open `http://127.0.0.1:5174`.

## Scope

- Six comparable preset systems: Clarity, Editorial, Instrument, Intelligence, Modern, Jade.
- Independent UI / prose / Chinese / monospace role controls.
- Font size, weight, line-height, letter-spacing, pane width, and light/dark controls.
- Actual local `@font-face` loading with `document.fonts.load()` status.
- Mixed-script Agent specimen covering conversation, streaming-adjacent rows, tool execution, code, numbers, table, and composer.
- Inventory view that distinguishes locally available files from unprovided candidates.
- TYPO-002 phase-II candidates: Geist Sans/Serif/Mono, Source Han Sans/Serif SC, IBM Plex Serif, IBM Plex Sans SC, and LXGW WenKai.
- Machine-readable `font-metrics.json`: file size, family metadata, glyph count, units per em, metrics, variable axes, OpenType features, and sample coverage.
- Evidence report in `phase2-research.md`, candidate tokens in `recommended-tokens.json` and `recommended-tokens.css`, and actual rendering captures in `screenshots/`.

## TYPO-002 research

The research branch compares the candidates under the same Agent/Studio specimen, viewport, palette, and controls. It records measured coverage and binary size rather than inferring support from family names. The added fonts were obtained only from official Vercel, Adobe, IBM, and LXGW upstream locations; the corresponding license files are retained beside the redistributable assets.

Run `npm run inspect:fonts` after changing local font assets. The script regenerates `font-metrics.json` from the binaries in `public/fonts`. The report explicitly calls out the limitations of Latin-first families, static CJK packages, and large regional CJK files.

## Independent reproduction

```powershell
git clone <private-repository-url>
cd ivdni-typography-lab
npm ci
npm run inspect:fonts
npm run build
```

No Atelier or production IVDNI repository is a dependency of this lab. `dist/` is generated and is not required for source reproduction.

## Evidence rules

No unavailable font is represented with a screenshot or a fake local file. Missing candidates remain documented in `font-inventory.md`. License text is preserved next to each copied font family under `public/fonts/<family>/`.

## Owner approval

This lab does not select or integrate a final Atelier font system. It exposes the evidence needed for owner calibration.
