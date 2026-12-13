# Font distribution and local import / 字体分发及导入

Ten baseline families are newly sourced from pinned Fontsource npm tarballs.
FONT_PROVENANCE.json records exact versions, registry URLs, SHA-512 tarball
integrity, SHA-256 binary hashes and original license hashes. Every distributed
font was extracted from that verified tarball, without modification. Original
copyright/OFL texts remain beside the families. These fonts are OFL-1.1, not MIT.
CSS retains the subset declarations used by this lab. See the manifest for actual versions.

Geist, Source Han, IBM Plex Serif/Sans SC and LXGW WenKai binaries from the old
lab are excluded because their binary provenance was not independently closed.
Choose any preset, choose its target font family and import role, then use
“Import local font” with your legitimately obtained WOFF2/WOFF/TTF/OTF.
The browser loads it through FontFace in memory; nothing is uploaded or persisted.
Before importing optional fonts, obtain them and their license from the official
Vercel geist-font, Adobe source-han-sans/source-han-serif, IBM plex or LXGW
LxgwWenKai repositories. Local use does not authorize redistribution.

All six presets, role controls, mixed-script specimens, themes and width controls
remain usable. Optional families fall back until imported; the inventory marks
this explicitly. Baseline presets A–D work with bundled verified fonts. E/F gain
the requested optional families after local import. Font metrics cover bundled
fonts only. Sample coverage does not imply universal Unicode coverage.

十个基础字体家族从固定版本 Fontsource 包重新获取并校验，许可证原文随附。
未闭环字体不随发行；选择预设和目标字体、导入角色后在页面本地导入，文件只保留在
浏览器内存，不上传。六套预设和全部对比控件保留；未导入可选字体时使用回退并明确标注。
