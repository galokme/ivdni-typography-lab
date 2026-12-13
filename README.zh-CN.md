# ivdni-typography-lab

[English](README.md) · [Architecture / 技术架构](ARCHITECTURE.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Third-party notices](THIRD_PARTY_NOTICES.md) · [Release notes](RELEASE_NOTES.md) · [Audit](OPEN_SOURCE_AUDIT.md)

独立 React 字体比较实验室：六套预设、中英文混排、字体角色与宽度控制、本地字体加载及可复现的字体指标。

## 安装与运行

需要 Node.js 22.12+ 和 npm，不依赖 IVDNI 主仓库或内部服务。

```sh
git clone https://github.com/galokme/ivdni-typography-lab.git
cd ivdni-typography-lab
npm ci
npm run inspect:fonts
npm run build
npm run dev
```

打开 http://127.0.0.1:5174/?preset=B 使用 Editorial 预设。切换 A–F、字体角色、宽度和主题，在 Inventory 查看字体。npm start 在 http://127.0.0.1:4174 预览构建产物。

## 边界

大型 CJK 字体会增加下载体积；样本覆盖率不代表完整 Unicode 覆盖。此工具不决定生产字体方案。所有字体保留 OFL-1.1 和原始版权声明。

## 许可证与版本

自有代码采用 [MIT](LICENSE)，第三方依赖及字体仍遵循原始许可证。
v0.1.0 最终发行门禁已通过，详见 OPEN_SOURCE_AUDIT.md。private: true 用于避免意外发布 npm 包。

See [font provenance and local import](FONT_IMPORT.md). 基础字体已重新核验；可选字体通过本地导入，详见该指南。
