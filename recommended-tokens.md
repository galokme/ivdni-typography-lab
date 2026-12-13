# Candidate token recommendations

These are comparison candidates, not a production recommendation.

## A — Clarity

```css
--font-ui: 'Inter Variable', 'Noto Sans SC Variable', sans-serif;
--font-prose: 'Source Serif 4 Variable', 'Noto Serif SC Variable', serif;
--font-mono: 'JetBrains Mono Variable', monospace;
--font-size-body: 16px;
--font-weight-body: 450;
--line-height-body: 1.62;
--line-height-cjk: 1.72;
--letter-spacing-ui: -0.01em;
```

## B — Editorial

```css
--font-ui: 'Schibsted Grotesk Variable', 'Noto Sans SC Variable', sans-serif;
--font-prose: 'Spectral', 'Noto Serif SC Variable', serif;
--font-mono: 'JetBrains Mono Variable', monospace;
--font-size-body: 16px;
--font-weight-body: 450;
--line-height-body: 1.64;
--line-height-cjk: 1.74;
--letter-spacing-ui: -0.007em;
```

## C — Instrument

```css
--font-ui: 'Instrument Sans Variable', 'Noto Sans SC Variable', sans-serif;
--font-prose: 'Newsreader Variable', 'Noto Serif SC Variable', serif;
--font-mono: 'JetBrains Mono Variable', monospace;
--font-size-body: 16px;
--font-weight-body: 450;
--line-height-body: 1.64;
--line-height-cjk: 1.74;
--letter-spacing-ui: -0.006em;
```

## Integration notes

Load each family’s local `index.css` once before application tokens. Preserve the CJK unicode-range shards so Chinese glyph coverage is not reduced to a Latin-only declaration. Use `font-variant-numeric: tabular-nums` for measurement rows and code. Keep `font-size-adjust: from-font` for mixed-script prose where supported. Validate candidates against your application requirements before integration.
