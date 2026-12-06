# 分发凭证，不是生产审批

每次只选一个 profile。`manifest.json` 的 `productionPackage.files` 是候选包的精确允许列表；不要复制整个实验室的 `public/fonts` 或整个 Vite `dist`。`sharedAssets.cssFaces` 给出配套的 CSS 描述符、URL 与 Unicode 范围。默认不带第二个中文字族。实验室没有对任何字体文件改名、转码或做子集化；原始许可证和完整的嵌入版权声明须随字体保留。修改版本必须另行审查保留名称与许可条件。

**为什么有的字体需要两份声明。** 原始 LICENSE 可能记录发行包的版权或年份，字体二进制的 name 表还可能记录早期作者。我们不以字符串不同直接判侵权，也不抹去其中一个。对下面的固定版本，逐个比对本地二进制与发行原件的 SHA-256，并比对 LICENSE 完整正文（只忽略换行和首尾空白）。`release-notices.json` 记录源 URL、相对路径、全部字节散列和内嵌版权，作为分发附加文件。缺少可复核证据的差异继续阻断，不能用别的字体代替。

- Noto Sans SC、Noto Serif SC：`@fontsource-variable/noto-sans-sc@5.3.0` 和 `@fontsource-variable/noto-serif-sc@5.3.0`。各自的 101 个文件与 `package/files` 一致。随包保留 Google Inc. 的 OFL 正文及二进制中的 Adobe 声明。
- IBM Plex Serif：IBM 的 `@ibm/plex-serif@2.0.0`，`package/fonts/complete/woff2` 中的 Regular 与库存一致。保留 2017 年的附带版权、Plex 保留名称和 2020 年二进制版权。
- Geist：Vercel 的 [v1.9.2 压缩包](https://github.com/vercel/geist-font/releases/tag/v1.9.2)；分别检查 Geist、GeistMono、GeistSerif 的 webfonts 与根 `OFL.txt`。源文件内的历史与包内现行版权均保留。
- LXGW WenKai 不是最终候选。历史目录曾误附 Adobe 的 Source 声明；本次仅把授权文件恢复为 [v1.530 原始 OFL](https://github.com/lxgw/LxgwWenKai/blob/v1.530/OFL.txt)，Git blob `bb1634cb03ee7202d5c66bf2754705493bd73e1e`。保留其 RFN 和额外许可，未将其加入生产清单。

离线检查：`node scripts/catalog.mjs --check`。从原件重新核验：用 `npm pack` 取上述三个固定 npm 包；将 Noto 包分别解到 `<R>/noto-sans-sc-5.3.0/package`、`<R>/noto-serif-sc-5.3.0/package`，IBM 包解到 `<R>/ibm-release/package`，将 Geist 的原始 ZIP 解到 `<R>/geist-release/geist-font`。在仓库根目录执行 `node scripts/verify-release.mjs <R>`，然后 `npm run catalog`。不需要将下载目录加入仓库。
