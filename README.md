# IVDNI Typography Lab · 研究已完成

Owner 已选定 **System B** 为生产候选：Instrument Sans（UI）、Spectral（正文）、Noto Sans SC（中文）、JetBrains Mono（代码）；Noto Serif SC 仅用于可选中文编辑正文。PR #1 送审，不代表已合并、部署或改动 Atelier。

**交给 Atelier：** [集成指南](distribution/system-b/HANDOFF.md) · [主包 ZIP](distribution/system-b/ivdni-system-b-core.zip) · [可选衬线 ZIP](distribution/system-b/ivdni-system-b-editorial-addon.zip) · [归档 SHA-256](distribution/system-b/SHA256SUMS.txt)。

| 研究阶段 | 状态 | 归档内容 |
|---|---|---|
| TYPO-001 | 已完成 | 独立实验室与初版交互样张 |
| TYPO-002 | 已完成 | 字体工程、原件与候选对照 |
| TYPO-003 | 已完成，独立评审通过 | 最终校准、逐图证据与 System B 交接 |

[最终校准报告](FINAL-CALIBRATION.md) · [二十格实绘证据](evidence/typo-003/README.md) · [研究实验室运行说明](START-HERE.md)。替代系统与历史推荐仍可复查，均不随 B 的生产包交付。

以下为早期阶段的历史文档。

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
