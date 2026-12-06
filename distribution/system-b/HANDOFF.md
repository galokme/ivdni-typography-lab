# Atelier 字体集成交接 · System B

**决策：Owner 已选定 System B 为生产候选。** 本次只交包，不改 Atelier、不部署、不合并。TYPO-001（独立实验室）、TYPO-002（字体工程与候选研究）、TYPO-003（最终校准与独立评审）均已完成。A、C、D、E 保留在研究仓库，不是发布选项。以下为未来经授权的 Atelier 集成步骤。

## 1. 取哪个包，复制到哪里

**默认只取 `ivdni-system-b-core.zip`。** 解压后，把其中的 `public/typography/system-b/` **原样**复制到未来目标项目的同名目录。ZIP 根的 `HANDOFF.md` 和 `core-manifest.json` 用于交接与审计，不必暴露为站点资源。若应用静态资源根不是 `public/`，将 `typography/system-b/` 放到对应的静态根，下方 URL 同步加上实际站点前缀。CSS 内字体路径相对样式表解析，不依赖域名。

| 用途 | 包内路径（相对于 `public/typography/system-b/`） | 实装样式 |
|---|---|---|
| UI · Instrument Sans | `fonts/instrument-sans/files/` | normal，变量 400–700；2 个 WOFF2 |
| 正文 · Spectral | `fonts/spectral/spectral-latin-400-normal.woff2`、`fonts/spectral/spectral-latin-500-normal.woff2`、`fonts/spectral/spectral-latin-400-italic.woff2` | 静态 Regular、Medium、Italic；仅这三个 Latin 面 |
| 中文 · Noto Sans SC | `fonts/noto-sans-sc/files/` | normal，变量 100–900；101 个 WOFF2 分片 |
| 代码 · JetBrains Mono | `fonts/jetbrains-mono/files/` | normal，变量 100–800；6 个 WOFF2 |
| 可选中文编辑衬线 · Noto Serif SC | **仅独立附加包**：`fonts/noto-serif-sc/files/` | normal，变量 200–900；101 个 WOFF2 分片 |

主包共 **112 个 WOFF2，4,711,232 字节字体数据**；附加包为 **101 个 WOFF2，6,027,992 字节字体数据**。这是全体积，不是某次页面请求量。`core-manifest.json` 和 `editorial-manifest.json` 逐文件列出原仓库路径、精确包内路径、浏览器 URL、字节数和 SHA-256。`SHA256SUMS.txt` 对应两个 ZIP，不用于估算网络性能。

## 2. 引入核验过的声明和 tokens

将以下两行放到应用的 HTML 头部（或使用等效的样式入口），在应用组件 CSS 之前加载：

```html
<link rel="stylesheet" href="/typography/system-b/faces.css">
<link rel="stylesheet" href="/typography/system-b/tokens.css">
```

`faces.css` 已包含全部 **112 条** `@font-face`，与上述 112 个文件一一对应。已保留原始 CSS 族名、`font-style`、权重范围、`font-display: swap` 与 `unicode-range`。例如 Spectral Medium 的 `src` 为 `url("./fonts/spectral/spectral-latin-500-normal.woff2")`，族名是 `Spectral`，`font-style: normal; font-weight: 500`。**使用完整声明文件，不要根据这个例子自建简化版或把所有 CJK 分片一起预加载。**

在字体生效的工作区根节点设置 `data-system="B"`。`tokens.css` 提供变量和 `font-synthesis: none`；不会擅自覆盖现有组件。将 Atelier 已有的语义样式接到这些变量即可：

```html
<section class="atelier-workspace" data-system="B" lang="zh-CN">…</section>
```

```css
.atelier-workspace { font-family: var(--type-ui); }
.atelier-workspace :is(button, input, textarea, select) { font: inherit; }
.agent-response, .studio-prose {
  font: var(--regular) var(--body-size) / var(--body-leading) var(--type-prose);
}
.studio-prose strong { font-weight: 500; }
.studio-prose em { font-style: italic; font-weight: 400; }
.studio-title { font-family: var(--type-prose); font-size: var(--display-size); }
.ui-label-strong { font-family: var(--type-ui); font-weight: var(--ui-strong); }
.atelier-workspace :is(code, pre, kbd), .atelier-workspace .command-input {
  font-family: var(--type-mono); font-size: var(--code-size);
}
```

默认角色：UI=`Instrument Sans Variable → Noto Sans SC Variable → sans-serif`；正文=`Spectral → Noto Sans SC Variable → serif`；中文优先=`Noto Sans SC Variable → Instrument Sans Variable → sans-serif`；代码=`JetBrains Mono Variable → Noto Sans SC Variable → monospace`。`tokens.json` 保留这些准确的 CSS 别名与顺序。正文 16px、行高 1.65、标题 42px、代码 13px；常规 400，**600 是 UI 强调，不是 Spectral 字重**。

**可选包不是默认依赖。** 仅中文编辑正文需要宋体时，解压 `ivdni-system-b-editorial-addon.zip`，合入同一静态目录；额外加载 `/typography/system-b/editorial-faces.css`。只在需要的编辑正文容器上同时放置 `data-system="B" data-serif="on"`。此时 `--type-prose` 为 `Spectral → Noto Serif SC Variable → Noto Sans SC Variable → serif`；拉丁仍用 Spectral，中文切为衬线，其他 UI 和代码不变。专门中文优先的编辑段才使用 `--type-chineseSerif`。未安装附加包时，不要加载该样式表或打开此开关。

## 3. 不应由集成人员“修正”的限制

**正文无真 600/700。** 在已验证样张中，Spectral 的 normal 600 请求实际绘制 `Spectral-Medium`（500）；400 斜体实际绘制 `Spectral-Italic`。不要把 500 宣告成 600/700，也不要开启合成粗体或斜体。若层级不足，优先使用字号、留白或上述真实 500；仅 UI 标签可用 Instrument Sans 的 600。未引用的 Spectral 字体不会随包交付。

**行内数学不是完整数学字库。** 对 `Δx = Σ(xᵢ − μ) / n`，已保存的 Windows Chromium `zh-CN` 样本实绘 Spectral 14 个字形、系统 Times New Roman 1 个、系统 SimSun 3 个。记录不提供逐码位归属；其他平台可能选不同字体或出现缺字。保持核验过的正文栈和 generic `serif` 末级回退，不绑死 Windows 字体名，不打包系统字体，不新增数学字体。不承诺 MathML、TeX 或跨系统逐像素一致。详细旁证在研究提交 `a28fd90143e8f7413cfb0a8e83dcd7af0f61d8e6` 的 `evidence/typo-003/B-light-320.json`。

## 4. 许可证和交付前检查

五个已选字族均附 SIL OFL 1.1。随原件保留 `fonts/instrument-sans/LICENSE`、`fonts/spectral/OFL.txt`、`fonts/noto-sans-sc/LICENSE`、`fonts/jetbrains-mono/LICENSE`；使用附加包时另保留 `fonts/noto-serif-sc/LICENSE`。Noto 两族还必须保留各自的 `release-notices.json`：它并非替代许可证，而是记录与上游发行文件匹配的哈希和额外嵌入版权。本次未改字体字节、内部名称、字形或格式。勿移除版权或单独售卖字体；未来如修改、重命名、子集化或转码，应另行核对 OFL、保留字体名称（含 Noto Sans SC 内嵌的 `Source`）及对应许可条件。不要把整个实验室 `dist/`、`public/fonts/` 或多候选 `distribution/tokens.css` 当作发布包。

仓库中重建：`python scripts/package-system-b.py`；核对已有输出：`python scripts/package-system-b.py --check`（Windows 也可用 `py`）。工具只读批准清单，校验源文件 SHA-256、face URL、ZIP 内容和归档字节，不启动新测试矩阵。交付前只需核对 ZIP 哈希、目标静态路径和选择器；本交接不授权合并或部署。
