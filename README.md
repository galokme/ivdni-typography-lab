# ivdni-typography-lab

[中文](README.zh-CN.md) · [Architecture / 技术架构](ARCHITECTURE.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Third-party notices](THIRD_PARTY_NOTICES.md) · [Release notes](RELEASE_NOTES.md) · [Audit](OPEN_SOURCE_AUDIT.md)

A standalone React typography comparison lab with six presets, mixed Chinese/Latin specimens, local fonts and reproducible font metrics.

## Install and run

Requires Node.js 22.12+ and npm; no IVDNI main repository or private services required.

```sh
git clone https://github.com/galokme/ivdni-typography-lab.git
cd ivdni-typography-lab
npm ci
npm run inspect:fonts
npm run build
npm run dev
```

Open http://127.0.0.1:5174/?preset=B for the Editorial preset. Choose presets A–F, change font roles, width and theme; use Inventory to inspect availability. `npm start` serves the built app at http://127.0.0.1:4174. Font metrics are sample coverage, not universal Unicode coverage.

## Scope and limitations

Large CJK font files increase download size. Specimen metrics are illustrative and font-metrics.json measures only the documented samples. This lab does not choose a production font system. Font binaries retain OFL-1.1 and their original copyright notices.

## License and release status

Project-owned code: [MIT](LICENSE). Third-party packages and fonts keep their
original licenses; the root MIT license does not replace them.
Version 0.1.0 is prepared; publication is blocked until server-side history clearance.
`private: true` intentionally prevents accidental npm publication.

See [font provenance and local import](FONT_IMPORT.md). 基础字体已重新核验；可选字体通过本地导入，详见该指南。
