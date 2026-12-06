# Font inventory / TYPO-001 + TYPO-002

The laboratory contains only locally copied font files. Original license files remain beside every family. Existing TYPO-001 assets came from `D:\IVDNI-DESKTOP-LAB\public\fonts`; TYPO-002 assets were downloaded from the official upstream release locations listed below on 2026-12-06.

## Existing local candidates

| Candidate | Role | Local evidence | License |
|---|---|---|---|
| Inter | Latin UI | variable WOFF2 with Latin/Cyrillic/Greek/Vietnamese shards | SIL OFL 1.1 |
| Instrument Sans | Latin UI | variable WOFF2 with Latin/Latin-ext | SIL OFL 1.1 |
| Schibsted Grotesk | Latin UI | variable WOFF2 with Latin/Latin-ext | SIL OFL 1.1 |
| IBM Plex Sans | Latin UI | variable WOFF2 with Latin/Cyrillic/Greek/Vietnamese shards | SIL OFL 1.1 |
| Source Serif 4 | Latin Serif | variable WOFF2 with Latin/Cyrillic/Greek/Vietnamese shards | SIL OFL 1.1 |
| Spectral | Latin Serif | static 300/400/500 normal + italic Latin shards | SIL OFL 1.1 |
| Newsreader | Latin Serif | variable WOFF2 with Latin/Latin-ext/Vietnamese | SIL OFL 1.1 |
| Noto Sans SC | Chinese | 119 local unicode-range shards, variable 100–900 | SIL OFL 1.1 |
| Noto Serif SC | Chinese | local unicode-range shards, variable 100–900 | SIL OFL 1.1 |
| JetBrains Mono | Monospace | variable WOFF2 with Latin/Cyrillic/Greek/Vietnamese shards | SIL OFL 1.1 |

## TYPO-002 official upstream assets

| Candidate | Local file | Upstream release | License / redistribution |
|---|---|---|---|
| Geist Sans | `phase2/geist/Geist[wght].woff2` | [Vercel geist-font v1.9.2](https://github.com/vercel/geist-font/releases/latest) | OFL 1.1; redistributable with license |
| Geist Serif | `phase2/geist-serif/GeistSerifVF.woff2` | [Vercel geist-font v1.9.2](https://github.com/vercel/geist-font/releases/latest) | OFL 1.1; ELSH axis |
| Geist Mono | `phase2/geist-mono/GeistMono[wght].woff2` | [Vercel geist-font v1.9.2](https://github.com/vercel/geist-font/releases/latest) | OFL 1.1; redistributable with license |
| Source Han Sans SC | `phase2/source-han-sans-sc/SourceHanSansSC-Regular.otf` | [Adobe Source Han Sans 2.005R](https://github.com/adobe-fonts/source-han-sans/releases/tag/2.005R) | OFL 1.1; SC regional package |
| Source Han Serif SC | `phase2/source-han-serif-sc/SourceHanSerifSC-Regular.otf` | [Adobe Source Han Serif 2.003R](https://github.com/adobe-fonts/source-han-serif/releases/tag/2.003R) | OFL 1.1; SC regional package |
| IBM Plex Serif | `phase2/ibm-plex-serif/IBMPlexSerif-Regular.woff2` | [IBM Plex Serif 2.0.0](https://github.com/IBM/plex/releases/tag/%40ibm%2Fplex-serif%402.0.0) | OFL 1.1; redistributable with license |
| IBM Plex Sans SC | `phase2/ibm-plex-sans-sc/IBMPlexSansSC-Regular.woff2` | [IBM Plex Sans SC package](https://github.com/IBM/plex/tree/master/packages/plex-sans-sc) | OFL 1.1; static SC package |
| LXGW WenKai | `phase2/lxgw-wenkai/LXGWWenKai-Regular.ttf` | [LXGW WenKai v1.530](https://github.com/lxgw/LxgwWenKai/releases/tag/v1.530) | OFL 1.1; keep OFL.txt and reserved-name rules |

Source Han full Pan-CJK archives are intentionally not copied. They exceed practical repository size for this lab; the SC regional release assets are sufficient for Chinese rendering comparison. No proprietary font was used.

## Runtime and engineering checks

`npm run inspect:fonts` writes `font-metrics.json` using Fontkit. It records file size, family/subfamily, glyph count, units per em, ascent/descent, x-height/cap-height when available, variable axes, OpenType feature count, and coverage for Latin, Simplified Chinese, punctuation, numeric, and code samples. The browser laboratory uses `document.fonts.load()` and actual `@font-face` declarations. It does not use screenshots or fallback fonts to represent unavailable candidates.

## Redistribution notes

Every copied phase2 family includes its upstream license text under `public/fonts/phase2/<family>/LICENSE.txt`. OFL-1.1 conditions still apply: do not sell font software by itself, keep license/copyright notices with redistributed copies, and respect Reserved Font Name restrictions for modified fonts.
