# Architecture / 技术架构

`src/main.tsx` owns presets, role controls, specimen and inventory UI.
`src/styles.css` defines layout and base font roles; the local import control loads optional candidates in browser memory. `public/fonts` contains redistributable fonts,
CSS and original licenses. `scripts/inspect-fonts.mjs` uses Fontkit to inspect
binary metadata and sample glyph coverage into `font-metrics.json`.
Vite builds a static client; no backend, credentials, database or main product
checkout is required. Font requests remain on the same local origin.

Data flow: controls → React state → CSS variables → browser font rendering.
The specimen's table numbers are demonstration copy, not live font measurements.

React 状态控制字体角色并写入 CSS 变量；浏览器加载同源字体。Fontkit 离线生成指标。
构建为静态客户端，无后端、密钥或主仓库依赖。示例表格数字不是实时测量数据。

See [font provenance and local import](FONT_IMPORT.md). 基础字体已重新核验；可选字体通过本地导入，详见该指南。
