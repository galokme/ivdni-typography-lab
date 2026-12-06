# TYPO-002 phase notes

The research branch extends the independent lab only. It does not modify Atelier or any production IVDNI repository.

## Reproduce

```powershell
npm install
npm run inspect:fonts
npm run build
npm run dev
```

`font-metrics.json` is regenerated from the actual local font binaries. The browser lab loads the new candidates through `src/phase2-fonts.css`; all specimens retain identical layout, color, copy, and viewport controls.

## Download policy

The added assets came from the official Vercel, Adobe, IBM, and LXGW upstream locations documented in `font-inventory.md` and `phase2-research.md`. Full Source Han Pan-CJK archives were intentionally not copied because the official archives exceed practical repository size; the official Simplified Chinese regional releases were used instead. Every copied asset has a neighboring license file.
