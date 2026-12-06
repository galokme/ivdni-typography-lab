# TYPO-003 字体校准实验室

> 关闭记录：TYPO-001、002、003 研究已完成。Owner 已选定 System B；以下保留评审时点的记录。生产交接以 [System B 集成指南](distribution/system-b/HANDOFF.md) 为准。


当前阶段只用于 Owner 审阅，没有合并或部署。推荐从[最终报告](FINAL-CALIBRATION.md)及[二十格截图与实绘证据](evidence/typo-003/README.md)开始。主入口是最终的 A–E；旧六组预设可在 `/legacy.html?preset=E` 或 `F` 复核。仓库根目录的 `phase2-research.md` 与 `recommended-tokens.*` 是历史材料，不代表最终候选。

## 独立运行

环境：Node.js 24、npm、私有仓库读取权限。复验截图另需 Chromium/Chrome（本次 Windows Chrome 158；可设置 `CHROMIUM_PATH`，历史脚本为 `CHROME_PATH`）。没有 Atelier 依赖。设备系统字体仅在不完整数学覆盖等情况下由浏览器回退。

```sh
git clone --branch research/typo-003-final https://github.com/galokme/ivdni-typography-lab.git
cd ivdni-typography-lab
npm ci
npm run inspect:fonts
npm run tokens
npm run catalog
node scripts/catalog.mjs --check
npm run build
node scripts/smoke.mjs
npm run dev
```

打开终端给出的本地地址。默认双栏 32/68；`/?system=B&width=320&theme=light` 可直接复核指定组合，`/?inventory=1` 是实时读取的资产库存。控制器可切换字号、可选中文衬线及主题，Composer 支持编辑，不发送到任何服务。

## 重生成证据

构建后运行 `npm run calibrate`。脚本自行启动和关闭本地 preview；20 次冷上下文测试输出为 `evidence/typo-003/{A..E}-{light,dark}-{320,480}.{png,json}`。相同样本文本、真实汉字/拉丁字体、准确面板宽度、每格截图中的底边、样式表、资源错误都是断言；不匹配会失败。重跑不会复刻历史时间戳或请求耗时。`node scripts/legacy-capture.mjs` 重建历史 E/F 和旁证，不覆盖最终矩阵。

## 生产候选不是实验室全包

[逐方案清单](distribution/manifest.json)选择一个 profile 的文件及配套 @font-face 声明；[JSON](distribution/tokens.json) 与 [CSS](distribution/tokens.css) 提供角色栈和共同尺度。`dist` 包含用于研究的全库存，不能整个当作生产字体包。查看[原件核对和可选包限制](distribution/PROVENANCE.md)。
