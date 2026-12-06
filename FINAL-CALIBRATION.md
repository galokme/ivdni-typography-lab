# TYPO-003｜最终字体校准

> 关闭记录：TYPO-001、002、003 研究已完成。Owner 已选定 System B；以下保留评审时点的记录。生产交接以 [System B 集成指南](distribution/system-b/HANDOFF.md) 为准。


**建议 Owner 先看 [A](evidence/typo-003/A-light-320.png) 和 [B](evidence/typo-003/B-light-320.png)。** 它们只换 UI 字族，正文、中文、代码和样张条件都不动。在这段 Agent 回复里，两者在 320px 下都是中文 5 行、英文 5 行；放宽到 480px 后都是 3 行、3 行。两者都有实际的 Spectral 斜体。若希望沿用基线，保留 A；若更喜欢 Instrument 的菜单、状态字和控件，B 是改动最少的候选。数据不足以替 Owner 决定这两种字形哪种更好看。

基线：`4aefa0def76f19996101c162eefff85ecaee2dc4`。本报告中的 A–E 仅指 TYPO-003，不是 TYPO-002 的同名字母。完整[二十格原图与逐图证据](evidence/typo-003/README.md)。

## 五种方案带来的实际差异

下表读数来自[本次 Chromium 记录](evidence/typo-003/index.json)。文件量是本地冷上下文中实际请求的字体响应体总字节，不是完整字体包，也不是公网传输估算。换行只数左侧固定的中、英文两段。

| 系统：UI / 正文 / 中文 / 代码 | 320px 中 / 英 | 480px 中 / 英 | 字体请求数 / 响应体字节 | 引文 italic；正文请求 600 时实际绘制 |
|---|---:|---:|---:|---|
| A：Schibsted Grotesk / Spectral / Noto Sans SC / JetBrains Mono | 5 / 5 | 3 / 3 | 24 / 1,151,292 | Spectral Italic；Medium 500 |
| B：Instrument Sans / Spectral / Noto Sans SC / JetBrains Mono | 5 / 5 | 3 / 3 | 24 / 1,134,632 | Spectral Italic；Medium 500 |
| C：Instrument Sans / Newsreader / Noto Sans SC / JetBrains Mono | 5 / 5 | 3 / 3 | 23 / 1,161,716 | 实际为直立体；可变 SemiBold 600 |
| D：Instrument Sans / IBM Plex Serif / Source Han Sans SC / JetBrains Mono | 5 / 6 | 3 / 4 | 4 / 16,669,728 | 两者都是 Plex Serif Regular 400 |
| E：Geist Sans / Geist Serif / Noto Sans SC / Geist Mono | 5 / 6 | 3 / 3 | 21 / 1,124,800 | 两者都是直立的 Geist Serif 400 |

**需要正文层级时，C 是比 A/B 更有意义的对照。** Newsreader 的实装 `wght` 轴是 200–800，600 探针确实命中 SemiBold；此处没有可用斜体面。A/B 的正文 600 请求则命中已有的 500。若引文必须靠真斜体辨认，选 A/B；若关键是正文的真半粗字，选 C。参见 [C 的字形记录](evidence/typo-003/C-light-320.json)。

**D 的主要成本是中文 OTF，不是英文字体。** 4 个请求里，思源黑体 SC Regular 单文件占 16,529,832 字节。请求少不等于下载少；它在这台机器上的请求时间跨度甚至与部分分片方案重叠，不能据此推断公网更快。E 的实测响应体最小，但比 B 只少 9,832 字节；它在窄栏多排一行英文，Geist Serif 的 `ELSH` 是形态轴而非字重轴，不能用它承诺粗体或斜体。参见 [D](evidence/typo-003/D-light-320.json) 与 [E](evidence/typo-003/E-light-320.json)。

## 基线、标点和缺字：看字形，不看 CSS 名称

每张图都在字体样式表加载完毕后，以代表性英文、汉字和代码调用 `document.fonts.load`，再等 `document.fonts.ready` 与两帧布局。然后用 Chromium 的 `CSS.getPlatformFontsForNode` 读取 **20 个可见节点**的字体内部名、PostScript 名、自定义字体标志和绘制字形数。UI、正文、中文、等宽四种角色分别有独立的拉丁和汉字探针；汉字回退不依赖系统默认字体。字形数并不等于 Unicode 码位数；有连字时尤其不能互换。`font-synthesis:none` 禁止造粗、造斜；表中描述的是 CDP 返回的实际面和已载入二进制/轴的交叉核对，不是从 `font-weight:600` 推断的结果。

同为 16px 正文，Canvas 字形 `x` 在基线上方的实际墨迹高度为 A/B **7px**、C **7px**、D **8px**、E **9px**。`中` 在 A/B/C/E 为基线上 14px、下 2px；D 为上 13px、下 2px。它们共享 CSS 基线，但字面并不同高。字体文件声明的 x-height/UPM 又是另一指标：Spectral 450/1000、Newsreader 852/2000、Plex Serif 516/1000、Geist Serif 530/1000。未对个别字体单独位移或缩放，以免破坏受控比较。

全角逗号 `，` 在五组正文都是 16px；半角逗号 `,` 在 A/B 为 4.000px，C 为 3.816px，D 为 4.288px，E 为 3.344px。五组代码栈里，0–9 单数字的测量宽度均为 9.600px；表格用相同小数位且右对齐。结论限于本次样本，不能外推到比例字体或任意金额格式。

**数学是明确的例外。** 对 `Δx = Σ(xᵢ − μ) / n`，A/B/C/E 的正文面各画 14 个字形，另有 Times New Roman 1 个、SimSun 3 个；D 的 Plex Serif 画 17 个，Times New Roman 补 1 个。CDP 提供逐节点计数，不标明是哪个码位；不据此猜具体缺字。系统字体没有被复制或列入分发包。这个实验检验的是行内 Unicode 公式，不是专业数学排版。精确的二进制/整族覆盖、测试串与缺失码位见[资产清单](public/asset-inventory.json)；不要把一个 Noto 分片的覆盖率误读为整族覆盖率。

## 采样边界与可复核性

桌面实验室默认 32% Agent / 68% Studio。受控测试只改候选、主题、Agent 宽度；截图均为 Windows Chrome 158.0.8127.108、1440 × 1420 CSS px、DPR 1、`zh-CN`。20 格的样张正文哈希相同，20 张 PNG 分别有 SHA-256。中文衬线默认关闭；开关另经实际 CDP 验证，不计入矩阵。固定表格时间码、错误、工具事件是标明的界面样本，不是测量或真实作业记录。

每格用新浏览器上下文、禁用 HTTP 缓存、访问本机生产构建。字体首个请求开始至末个响应结束的范围，A 为 96.6–158.3ms，B 为 94.6–101.0ms，C 为 169.7–231.8ms，D 为 107.8–133.4ms，E 为 150.6–163.9ms。每个宽度/主题一次，没有模拟网络、反复取中位数或清空操作系统文件缓存；这些是本次观测，不是公网延迟、FOIT/FOUT 时间或速度排名。尚无 iOS、macOS、Android、不同 DPR、读者盲测或阅读速度实验。机器字形名也可能随 OS 变化。

## 发行边界与历史校正

库存来自 **18 个本地族目录、253 个二进制文件**；两套 Noto SC 各有 101 个分片。CSS 声明没有指向缺失文件。7 个未被 CSS 引用的 Spectral 文件仍保留在实验室，但不入候选包。[分发清单](distribution/manifest.json)按 A–E 分别列出允许携带的文件，不能把五组取并集发布。五套基本方案均通过本地候选门禁，并非生产审批；Noto Serif SC 独立可选，Source Han Serif SC 的独立可选包因附带与内嵌版权年份不同仍阻断。详情见[原件及保留名称说明](distribution/PROVENANCE.md)。本次没有改动字体二进制。

旧版 [E / Modern](screenshots/preset-E.png) 与 [F / Jade](screenshots/preset-F.png) 从保留的旧预设重拍，每张另有同名 JSON。前者实绘 Geist Sans/Serif/Mono 与 Noto Sans SC；后者实绘 Instrument Sans、Plex Serif、思源黑体 SC 与 JetBrains Mono。修正了旧代码块落到 Consolas 的问题；旧版表格固定数字现明确标为示例。这两张与新矩阵分开，不用于本轮跨方案计数。

[候选 CSS tokens](distribution/tokens.css) 与 [JSON tokens](distribution/tokens.json) 对应同一组定义。没有修改 Atelier，未选择生产字体。最终决定由 Owner 作出。
