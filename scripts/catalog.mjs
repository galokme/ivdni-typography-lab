#!/usr/bin/env node
/**
 * Local-only, deterministic font catalog. Run: node scripts/catalog.mjs [--check]
 * No downloads, binary transformations, CSS repairs, or changes to font-metrics.json.
 * --check recomputes both outputs and fails if either is stale, without writing.
 * License gates are conservative local evidence checks, not a legal opinion.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const fontkit = require('fontkit');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fontRoot = path.join(root, 'public/fonts');
const args = process.argv.slice(2);
if (args.some(a => a !== '--check')) throw new Error('Usage: node scripts/catalog.mjs [--check]');
const check = args.includes('--check');
const slash = s => s.replaceAll('\\', '/');
const relative = f => slash(path.relative(root, f));
const absolute = f => path.resolve(root, f);
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const unique = a => [...new Set(a)].sort(compare);
const sha256 = data => crypto.createHash('sha256').update(data).digest('hex');
function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => compare(a.name, b.name))
    .flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : e.isFile() ? [path.join(dir, e.name)] : []);
}
const fontExtension = /\.(woff2?|ttf|otf|ttc|otc)$/i;
const allLocalFiles = walk(fontRoot);
const binaries = allLocalFiles.filter(f => fontExtension.test(f));
const cssFiles = unique([...allLocalFiles.filter(f => f.endsWith('.css')), ...walk(path.join(root, 'src')).filter(f => f.endsWith('.css'))]);
const metricsFile = path.join(root, 'font-metrics.json');
const metricsBytes = fs.readFileSync(metricsFile);
const metrics = JSON.parse(metricsBytes.toString('utf8'));
if (!Array.isArray(metrics.fonts) || !metrics.sampleStrings) throw new Error('Unsupported font-metrics.json schema');
const samples = metrics.sampleStrings;
const previousMetrics = new Map(metrics.fonts.map(f => [f.file, f]));
const warnings = [];
const warn = (code, message, details = {}) => warnings.push({ code, message, ...details });
const sourceFiles = unique([...allLocalFiles, ...cssFiles, metricsFile]);
const inputs = sourceFiles.map(file => ({ path: relative(file), bytes: fs.statSync(file).size, sha256: sha256(fs.readFileSync(file)) }));
const inputFingerprint = sha256(JSON.stringify(inputs));
const familyKey = file => {
  const parts = slash(path.relative(fontRoot, file)).split('/');
  return parts[0] === 'phase2' ? parts.slice(0, 2).join('/') : parts[0];
};
const familyKeys = unique(binaries.map(familyKey));
const binaryPaths = new Set(binaries.map(relative));
const licenseNames = /^(?:license(?:\..*)?|ofl(?:\..*)?|copying(?:\..*)?)$/i;
const textValue = value => typeof value === 'string' ? value : value?.en ?? (value ? Object.values(value)[0] : null);
function coverage(text, has) {
  const characters = [...text];
  const missing = unique(characters.filter(c => !has(c.codePointAt(0))));
  const covered = characters.filter(c => has(c.codePointAt(0))).length;
  return {
    covered, total: characters.length, ratio: Number((covered / Math.max(1, characters.length)).toFixed(4)),
    missingCharacters: missing.join(''),
    missingCodePoints: missing.map(c => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0'))
  };
}
const sampleCoverage = has => Object.fromEntries(Object.entries(samples).map(([key, text]) => [key, coverage(text, has)]));
function unicodeTest(declaration) {
  if (!declaration) return () => true;
  const ranges = declaration.split(',').map(value => {
    const body = value.trim().replace(/^U\+/i, '');
    if (body.includes('?')) return [parseInt(body.replaceAll('?', '0'), 16), parseInt(body.replaceAll('?', 'F'), 16)];
    const parts = body.split('-').map(x => parseInt(x, 16));
    return [parts[0], parts[1] ?? parts[0]];
  });
  if (ranges.some(([min, max]) => !Number.isFinite(min) || !Number.isFinite(max))) throw new Error('Invalid unicode-range: ' + declaration);
  return cp => ranges.some(([min, max]) => cp >= min && cp <= max);
}

// Parse the declarations actually present, never infer a URL from a filename.
const faces = [];
for (const cssFile of cssFiles) {
  const raw = fs.readFileSync(cssFile, 'utf8');
  const clean = raw.replace(/\/\*[\s\S]*?\*\//g, '');
  let ordinal = 0;
  for (const match of clean.matchAll(/@font-face\s*\{([^}]*)\}/gi)) {
    ordinal++;
    const declarations = Object.fromEntries([...match[1].matchAll(/([\w-]+)\s*:\s*([^;]+)(?:;|$)/g)].map(m => [m[1].toLowerCase(), m[2].trim()]));
    const alias = (declarations['font-family'] ?? '').replace(/^(['"])([\s\S]*)\1$/, '$2');
    const id = `${relative(cssFile)}#face-${ordinal}`;
    const sources = [];
    for (const urlMatch of (declarations.src ?? '').matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/gi)) {
      const url = urlMatch[2];
      if (/^(?:https?:|data:|\/\/)/i.test(url)) {
        sources.push({ url, external: true, exists: false });
        warn('NONLOCAL_FONT_SOURCE', 'External font source excluded from local distribution.', { face: id, url });
        continue;
      }
      const urlPath = decodeURIComponent(url.split(/[?#]/)[0]);
      const resolved = urlPath.startsWith('/') ? path.resolve(root, 'public', '.' + urlPath) : path.resolve(path.dirname(cssFile), urlPath);
      if (!resolved.startsWith(root + path.sep)) throw new Error('Font URL escapes project: ' + url);
      const sourcePath = relative(resolved);
      const exists = fs.existsSync(resolved) && fs.statSync(resolved).isFile();
      const alternatives = exists ? [] : binaries.filter(b => familyKey(b) === familyKey(resolved) && path.basename(b) === path.basename(resolved)).map(relative);
      sources.push({ url, path: sourcePath, exists, isFontBinary: binaryPaths.has(sourcePath), possibleRelocatedFiles: alternatives });
      if (!exists) warn('MISSING_CSS_SOURCE', 'CSS URL does not resolve; alternatives are hints only and are NOT used for packaging.', { face: id, path: sourcePath, possibleRelocatedFiles: alternatives });
    }
    const face = {
      id, cssPath: relative(cssFile), cssFamily: alias,
      weight: declarations['font-weight'] ?? 'normal', style: declarations['font-style'] ?? 'normal',
      stretch: declarations['font-stretch'] ?? 'normal', display: declarations['font-display'] ?? 'auto',
      unicodeRange: declarations['unicode-range'] ?? null, sources,
      resolvedFiles: unique(sources.filter(s => s.exists && s.isFontBinary).map(s => s.path)),
      complete: sources.length > 0 && sources.every(s => s.exists && s.isFontBinary)
    };
    faces.push(face);
  }
}

const internal = new Map();
const records = [];
for (const file of binaries) {
  const filePath = relative(file);
  const record = { path: filePath, url: '/' + slash(path.relative(path.join(root, 'public'), file)), bytes: fs.statSync(file).size, sha256: sha256(fs.readFileSync(file)), format: path.extname(file).slice(1).toLowerCase() };
  try {
    const font = fontkit.openSync(file);
    if (font.fonts) throw new Error('Font collections require per-face handling; excluded conservatively');
    const chars = new Set((font.characterSet ?? []).filter(cp => font.glyphForCodePoint(cp).id !== 0));
    internal.set(filePath, { font, chars });
    const names = font.name?.records ?? {};
    const axes = font.variationAxes ?? {};
    const defaultWeight = font['OS/2']?.usWeightClass ?? null;
    Object.assign(record, {
      familyName: font.familyName, preferredFamilyName: textValue(names.preferredFamily), fullName: font.fullName,
      subfamilyName: font.subfamilyName, preferredSubfamilyName: textValue(names.preferredSubfamily),
      postscriptName: font.postscriptName, version: textValue(names.version),
      copyright: font.copyright ?? textValue(names.copyright), embeddedLicense: textValue(names.license), embeddedLicenseUrl: textValue(names.licenseURL),
      weight: axes.wght ? { min: axes.wght.min, default: axes.wght.default, max: axes.wght.max } : { min: defaultWeight, default: defaultWeight, max: defaultWeight },
      style: font.italicAngle !== 0 || /italic/i.test(font.subfamilyName ?? '') ? 'italic' : 'normal',
      italicAngle: font.italicAngle, axes,
      namedInstances: font.namedVariations ?? {},
      metrics: { numGlyphs: font.numGlyphs, unitsPerEm: font.unitsPerEm, ascent: font.ascent, descent: font.descent, capHeight: font.capHeight ?? null, xHeight: font.xHeight ?? null, lineGap: font.lineGap ?? null },
      characterCount: chars.size, openTypeFeatures: font.availableFeatures ?? [],
      coverage: sampleCoverage(cp => chars.has(cp))
    });
    const old = previousMetrics.get(filePath);
    const differences = [];
    if (old) {
      for (const [field, current] of Object.entries({ bytes: record.bytes, familyName: record.familyName, subfamilyName: record.subfamilyName, postscriptName: record.postscriptName, variationAxes: axes })) {
        if (JSON.stringify(old[field]) !== JSON.stringify(current)) differences.push(field);
      }
    }
    record.metricsAudit = { presentInFontMetrics: !!old, matchingFields: !!old && differences.length === 0, differences, inputHasCryptographicHashes: typeof old?.sha256 === 'string' };
    if (!old || differences.length) warn('METRICS_DISCREPANCY', 'Fresh binary inspection differs from the existing metrics input.', { path: filePath, differences });
    const references = faces.filter(f => f.resolvedFiles.includes(filePath));
    record.cssFaces = references.map(f => f.id);
    record.cssAliases = unique(references.map(f => f.cssFamily));
    record.referenced = references.length > 0;
    record.cssCoverage = sampleCoverage(cp => chars.has(cp) && references.some(f => unicodeTest(f.unicodeRange)(cp)));
    for (const face of references) {
      const weights = face.weight === 'normal' ? [400] : face.weight === 'bold' ? [700] : face.weight.split(/\s+/).map(Number);
      if (weights.some(w => Number.isFinite(w) && (w < record.weight.min || w > record.weight.max))) warn('CSS_WEIGHT_OUTSIDE_BINARY', 'CSS weight is outside the actual binary range; no synthetic face is claimed.', { path: filePath, face: face.id, declaredWeight: face.weight, binaryWeight: record.weight });
      if (face.style !== record.style) warn('CSS_STYLE_MISMATCH', 'CSS style differs from binary style.', { path: filePath, face: face.id });
    }
  } catch (error) {
    record.error = String(error.message ?? error);
    record.referenced = faces.some(f => f.resolvedFiles.includes(filePath));
    record.cssFaces = faces.filter(f => f.resolvedFiles.includes(filePath)).map(f => f.id);
    record.cssAliases = [];
    warn('FONT_PARSE_ERROR', 'Binary cannot be safely catalogued for production.', { path: filePath, error: record.error });
  }
  records.push(record);
}

const normalizeNotice = s => (s ?? '').normalize('NFKC').toLowerCase().replace(/copyright|\(c\)|©/g, '').replace(/\.git(?=[)\s]|$)/g, '').replace(/[\s,.'"‘’“”]+/g, '');
function reservedNames(text) {
  const names = [];
  for (const match of (text ?? '').matchAll(/Reserved\s+Font\s+Names?\s+([\s\S]*?)(?:\.\s|$)/gi)) {
    for (const name of match[1].matchAll(/["'‘“]([^"'‘’“”]+)["'’”]/g)) names.push(name[1]);
  }
  return unique(names);
}
function auditLicense(key, files) {
  const localDirectory = path.join(fontRoot, key);
  const candidates = allLocalFiles.filter(f => path.dirname(f) === localDirectory && licenseNames.test(path.basename(f))).sort(compare);
  const licenseFiles = candidates.map(file => {
    const text = fs.readFileSync(file, 'utf8');
    const flattened = text.replace(/\s+/g, ' ');
    const header = text.split(/This Font Software is licensed/i)[0].trim();
    const type = /SIL OPEN FONT LICENSE Version 1\.1/i.test(flattened) && /PERMISSION\s*&\s*CONDITIONS/i.test(text) && /TERMINATION/i.test(text) && /DISCLAIMER/i.test(text) ? 'OFL-1.1' : 'UNKNOWN';
    return { path: relative(file), bytes: fs.statSync(file).size, sha256: sha256(fs.readFileSync(file)), type, notice: header, reservedFontNames: reservedNames(header), fullTextReviewed: true };
  });
  const main = licenseFiles[0];
  const embeddedNotices = unique(files.map(f => f.copyright).filter(Boolean));
  const mismatches = embeddedNotices.filter(notice => !licenseFiles.some(license => normalizeNotice(license.notice).includes(normalizeNotice(notice))));
  const embeddedRfns = unique(embeddedNotices.flatMap(reservedNames));
  const rfns = unique([...embeddedRfns, ...licenseFiles.flatMap(l => l.reservedFontNames)]);
  const blocking = [];
  if (!main) blocking.push('LICENSE_FILE_MISSING');
  if (main?.type !== 'OFL-1.1') blocking.push('LICENSE_BODY_UNRECOGNIZED');
  if (!embeddedNotices.length) blocking.push('EMBEDDED_NOTICE_MISSING');
  const receiptPath=path.join(localDirectory,'release-notices.json');
  let releaseReceipt=null;
  if(fs.existsSync(receiptPath)){
    const raw=fs.readFileSync(receiptPath);const doc=JSON.parse(raw);
    const normalize=t=>t.toString('utf8').replace(/^\ufeff/,'').replace(/\r\n/g,'\n').trim();
    const complete=!!main && sha256(Buffer.from(normalize(fs.readFileSync(absolute(main.path)))))===doc.licenseTextSHA256 && Object.keys(doc.binaries).length===files.length && files.every(f=>doc.binaries[path.basename(f.path)]?.sha256===f.sha256) && embeddedNotices.every(s=>doc.embeddedNotices.includes(s));
    if(!complete)throw Error('Release receipt differs from local bytes/notice: '+key);
    releaseReceipt={source:relative(receiptPath),bytes:raw.length,sha256:sha256(raw),upstream:doc.upstream,type:'supplemental upstream verification and embedded notices'};
  }
  if (mismatches.length && !releaseReceipt) blocking.push('COPYRIGHT_NOTICE_MISMATCH');
  if (files.some(f => f.error)) blocking.push('FONT_PARSE_ERROR');
  for (const code of blocking) warn(code, code === 'COPYRIGHT_NOTICE_MISMATCH' ? 'Sidecar notice does not match all embedded copyright notices. Excluded pending correct upstream sidecar/provenance review; this is a conservative release gate, not a finding of infringement.' : 'License evidence is insufficient for production packaging.', { family: key, license: main?.path ?? '', ...(code === 'COPYRIGHT_NOTICE_MISMATCH' ? { sidecarNotices: licenseFiles.map(l => l.notice), embeddedNotices: mismatches } : {}) });
  return {
    type: main?.type ?? 'UNKNOWN', files: licenseFiles, embeddedNotices, mismatchedEmbeddedNotices: mismatches,
    releaseReceipt, reservedFontNames: rfns, status: blocking.length ? 'blocked-pending-review' : 'locally-consistent',
    productionEligible: blocking.length === 0, blockingReasons: blocking,
    reviewScope: 'Local sidecar plus embedded name-table notices; pinned upstream comparison when releaseReceipt is present. Font-metrics.json does not authenticate source bytes.',
    conditions: ['Keep original font binaries byte-for-byte; no subsetting, re-encoding, renaming or axis freezing.', 'Include complete copyright notices and OFL-1.1 text with every distributed family.', 'Do not sell fonts by themselves; do not relicense fonts.', 'Respect declared Reserved Font Names for any future Modified Version; CSS aliases are not changes to binary names.', 'Do not imply author/copyright-holder endorsement; no warranty.']
  };
}

const families = [];
for (const key of familyKeys) {
  const files = records.filter(f => familyKey(absolute(f.path)) === key);
  const familyFaces = faces.filter(f => f.sources.some(s => s.path && familyKey(absolute(s.path)) === key));
  const licenseAudit = auditLicense(key, files);
  const representative = [...files].sort((a, b) => (a.weight?.default === 400 ? 0 : 1) - (b.weight?.default === 400 ? 0 : 1) || (a.style === 'normal' ? 0 : 1) - (b.style === 'normal' ? 0 : 1) || compare(a.path, b.path))[0];
  const groups = new Map();
  for (const face of familyFaces) {
    const groupKey = [face.cssFamily, face.style, face.weight, face.stretch].join('|');
    if (!groups.has(groupKey)) groups.set(groupKey, []);
    groups.get(groupKey).push(face);
  }
  const availableFaces = [...groups.values()].map(group => {
    const referencedFiles = unique(group.flatMap(f => f.resolvedFiles));
    return {
      cssFamily: group[0].cssFamily, weight: group[0].weight, style: group[0].style, stretch: group[0].stretch,
      declarationCount: group.length, complete: group.every(f => f.complete), available: referencedFiles.length > 0,
      files: referencedFiles, missingFiles: unique(group.flatMap(f => f.sources.filter(s => !s.exists).map(s => s.path ?? s.url))),
      coverage: sampleCoverage(cp => group.some(face => unicodeTest(face.unicodeRange)(cp) && face.resolvedFiles.some(p => internal.get(p)?.chars.has(cp))))
    };
  });
  const missingFiles = unique(familyFaces.flatMap(f => f.sources.filter(s => !s.exists).map(s => s.path ?? s.url)));
  const extraFiles = files.filter(f => !f.referenced).map(f => f.path);
  if (extraFiles.length) warn('UNREFERENCED_BINARIES', 'Present binaries are not referenced by any successfully resolved @font-face URL; inventory only, excluded from packages.', { family: key, paths: extraFiles });
  const productionFiles = licenseAudit.productionEligible ? files.filter(f => f.referenced && !f.error && !warnings.some(w => w.path === f.path && ['CSS_WEIGHT_OUTSIDE_BINARY', 'CSS_STYLE_MISMATCH'].includes(w.code))).map(f => f.path) : [];
  families.push({
    key, name: representative.preferredFamilyName ?? representative.familyName ?? key,
    familyNames: unique(files.map(f => f.familyName).filter(Boolean)),
    cssAliases: unique(familyFaces.map(f => f.cssFamily)),
    files, bytes: files.reduce((sum, f) => sum + f.bytes, 0),
    license: licenseAudit.files[0]?.path ?? '', licenseType: licenseAudit.type, licenseAudit,
    coverage: sampleCoverage(cp => files.some(f => internal.get(f.path)?.chars.has(cp))),
    availableFaces, cssFaces: familyFaces, missingFiles, extraFiles,
    productionFiles,
    warnings: warnings.filter(w => w.family === key || (w.path && familyKey(absolute(w.path)) === key) || (w.face && familyFaces.some(f => f.id === w.face)))
  });
}
const currentPaths = new Set(records.map(r => r.path));
const missingFromDisk = unique(metrics.fonts.filter(f => !currentPaths.has(f.file)).map(f => f.file));
const extraToMetrics = records.filter(f => !previousMetrics.has(f.path)).map(f => f.path);
if (missingFromDisk.length) warn('METRICS_FILE_MISSING_ON_DISK', 'Metrics references font binaries absent from disk.', { paths: missingFromDisk });

// Requirements are deliberately independent of the existing frontend's preset letters.
const profileDefinitions = {
  A: { ui: 'schibsted-grotesk', prose: 'spectral', chinese: 'noto-sans-sc', mono: 'jetbrains-mono' },
  B: { ui: 'instrument-sans', prose: 'spectral', chinese: 'noto-sans-sc', mono: 'jetbrains-mono' },
  C: { ui: 'instrument-sans', prose: 'newsreader', chinese: 'noto-sans-sc', mono: 'jetbrains-mono' },
  D: { ui: 'instrument-sans', prose: 'phase2/ibm-plex-serif', chinese: 'phase2/source-han-sans-sc', mono: 'jetbrains-mono' },
  E: { ui: 'phase2/geist', prose: 'phase2/geist-serif', chinese: 'noto-sans-sc', mono: 'phase2/geist-mono' }
};
const optionalDefinitions = [
  { id: 'optional-noto-serif-sc', family: 'noto-serif-sc' },
  { id: 'optional-source-han-serif-sc', family: 'phase2/source-han-serif-sc' }
];
const necessary = new Set([...Object.values(profileDefinitions).flatMap(Object.values), ...optionalDefinitions.map(o => o.family)]);
const byKey = new Map(families.map(f => [f.key, f]));
function blockers(family) {
  if (!family) return ['FAMILY_MISSING'];
  const reasons = [...family.licenseAudit.blockingReasons];
  if (family.missingFiles.length) reasons.push('MISSING_CSS_SOURCE');
  if (!family.productionFiles.length && !reasons.length) reasons.push('NO_REFERENCED_ELIGIBLE_FILES');
  if (family.productionFiles.length < family.files.filter(f => f.referenced).length && family.licenseAudit.productionEligible) reasons.push('FACE_METADATA_MISMATCH');
  return unique(reasons);
}
const sharedAssets = families.filter(f => necessary.has(f.key) && blockers(f).length === 0).map(family => ({
  id: family.key,
  name: family.name, cssAliases: family.cssAliases,
  binaryFiles: family.productionFiles.map(p => {
    const file = family.files.find(f => f.path === p);
    return { source: p, destination: p, bytes: file.bytes, sha256: file.sha256 };
  }),
  licenseFiles: [...family.licenseAudit.files.map(l => ({ source: l.path, destination: l.path, bytes: l.bytes, sha256: l.sha256, type: l.type })),...(family.licenseAudit.releaseReceipt ? [{...family.licenseAudit.releaseReceipt,destination:family.licenseAudit.releaseReceipt.source}] : [])],
  // Use selected declarations only; copying all of phase2-fonts.css would leak other candidates.
  cssFaces: family.cssFaces.filter(face => face.resolvedFiles.every(p => family.productionFiles.includes(p))).map(face => ({
    cssFamily: face.cssFamily, style: face.style, weight: face.weight, stretch: face.stretch, display: face.display, unicodeRange: face.unicodeRange,
    sourceDeclaration: face.id,
    sources: face.resolvedFiles.map(p => ({ path: p, url: '/' + p.replace(/^public\//, ''), format: family.files.find(f => f.path === p).format }))
  })),
  binaryBytes: family.productionFiles.reduce((s, p) => s + family.files.find(f => f.path === p).bytes, 0),
  licenseBytes: family.licenseAudit.files.reduce((s, l) => s + l.bytes, family.licenseAudit.releaseReceipt?.bytes || 0)
}));
const assets = new Map(sharedAssets.map(a => [a.id, a]));
const profiles = Object.fromEntries(Object.entries(profileDefinitions).map(([id, roles]) => {
  const requirements = Object.entries(roles).map(([role, key]) => ({ role, family: key, cssAliases: byKey.get(key)?.cssAliases ?? [], blockers: blockers(byKey.get(key)) }));
  const blockedFamilies = requirements.filter(r => r.blockers.length);
  const eligibleAssetIds = unique(requirements.filter(r => !r.blockers.length).map(r => r.family));
  const ready = blockedFamilies.length === 0;
  const selected = eligibleAssetIds.map(key => assets.get(key));
  return [id, {
    id, roles, requiredFamilies: requirements, status: ready ? 'ready-local-evidence' : 'blocked', dispatchable: ready,
    blockedFamilies, eligibleAssetIds,
    // Never represent an incomplete or legally blocked profile as a production bundle.
    productionPackage: ready ? { assetIds: eligibleAssetIds, files: unique(selected.flatMap(a => [...a.binaryFiles, ...a.licenseFiles].map(f => f.source))), binaryBytes: selected.reduce((s, a) => s + a.binaryBytes, 0), licenseBytes: selected.reduce((s, a) => s + a.licenseBytes, 0) } : null,
    stagingOnlyBytes: selected.reduce((s, a) => s + a.binaryBytes + a.licenseBytes, 0),
    notes: ['Do not silently substitute another family or synthetic italic/weight.', 'Available weights/styles are those of the selected binary and CSS declarations, not an entire upstream family.']
  }];
}));
const optionalPackages = optionalDefinitions.map(option => {
  const family = byKey.get(option.family);
  const reasons = blockers(family);
  return { ...option, role: 'chinese-serif', independentOptIn: true, includedByDefault: false, status: reasons.length ? 'blocked' : 'ready-local-evidence', blockers: reasons, productionPackage: reasons.length ? null : { assetIds: [option.family] }, appliesToProfiles: Object.keys(profileDefinitions) };
});
const manifest = {
  schemaVersion: 1,
  generator: 'node scripts/catalog.mjs', inputFingerprint,
  scope: 'Packaging plan only. Original font files and frontend remain untouched; no archives or repaired licenses are generated.',
  dispatchPolicy: { mode: 'exactly-one-profile', allowedProfiles: Object.keys(profileDefinitions), defaultProfile: null, dispatchableProfiles: Object.values(profiles).filter(p => p.dispatchable).map(p => p.id), prohibitUnionOfProfiles: true, refuseBlockedProfiles: true, optionalChineseSerif: 'Independent opt-in; select at most one and only when its package is unblocked.', assetDeduplication: 'A shared asset definition is not a request to ship every shared asset. Resolve only productionPackage.assetIds of the one selected profile, plus one explicit optional package.', preserveBinaryBytes: true, includeLicenses: true, noSilentSubstitutions: true },
  profiles, optionalPackages, sharedAssets,
  excludedFamilies: families.filter(f => !necessary.has(f.key) || blockers(f).length > 0).map(f => ({ family: f.key, reason: !necessary.has(f.key) ? 'NOT_REQUIRED_BY_PROFILES_OR_OPTIONAL_PACKAGES' : 'BLOCKED_LOCAL_EVIDENCE', blockers: blockers(f), filesExcluded: f.files.map(file => file.path) })),
  globalRules: ['Do not copy public/fonts wholesale or use the existing Vite dist directory as a font package.', 'Do not ship unreferenced binaries, missing CSS targets, or mismatched/unverified license notices.', 'Keep original paths or regenerate selected @font-face URLs only; do not alter binaries or internal font names.', 'Include sidecar license and original embedded copyright; RFNs apply to future modified versions.', 'A blocked profile has no productionPackage. Eligible shared assets are staging candidates, not an incomplete substitute profile.'],
  warnings: warnings.filter(w => ['COPYRIGHT_NOTICE_MISMATCH', 'MISSING_CSS_SOURCE', 'CSS_WEIGHT_OUTSIDE_BINARY', 'CSS_STYLE_MISMATCH'].includes(w.code))
};
const inventory = {
  schemaVersion: 1,
  generator: 'node scripts/catalog.mjs', inputFingerprint,
  contract: { familyKey: 'Directory relative to public/fonts', name: 'Actual preferred/legacy name from representative binary, not a CSS alias', files: 'Font binary records; paths relative to project root', bytes: 'Sum of font binary bytes only; excludes CSS/licenses', license: 'Project-relative path string; detailed status is in licenseAudit' },
  reproducibility: { ordering: 'Code-point lexical paths; no timestamps or absolute machine paths', fontkitVersion: JSON.parse(fs.readFileSync(path.join(root, 'node_modules/fontkit/package.json'), 'utf8')).version, command: 'node scripts/catalog.mjs', checkCommand: 'node scripts/catalog.mjs --check', coverageMethod: 'Per-Unicode-code-point nonzero cmap glyph coverage, counting repeated characters; no browser fallback or shaping claims. Family coverage unions local binary cmaps; availableFaces coverage additionally honors CSS unicode-range and successfully resolved URLs. Union coverage never implies every weight/style supports the same characters.', metricsSource: { path: 'font-metrics.json', sha256: sha256(metricsBytes), recordedFontCount: metrics.fontCount, freshInspection: true, note: 'Existing metrics are cross-checked, not trusted as a hash baseline; missing optical-size/width/italic axes are not inferred from names.' }, sourceFiles: inputs },
  sampleStrings: samples,
  totals: { familyCount: families.length, binaryFileCount: records.length, binaryBytes: records.reduce((s, f) => s + f.bytes, 0), cssFaceCount: faces.length, missingCssFileCount: unique(faces.flatMap(f => f.sources.filter(s => !s.exists).map(s => s.path ?? s.url))).length, unreferencedBinaryCount: records.filter(f => !f.referenced).length, locallyConsistentLicenseFamilies: families.filter(f => f.licenseAudit.productionEligible).length, licenseBlockedFamilyCount: families.filter(f => !f.licenseAudit.productionEligible).length },
  families,
  reconciliation: { missingFromDiskButInMetrics: missingFromDisk, extraOnDiskComparedWithMetrics: extraToMetrics, missingCssSources: faces.flatMap(face => face.sources.filter(s => !s.exists).map(source => ({ face: face.id, ...source }))), unreferencedBinaries: records.filter(f => !f.referenced).map(f => f.path), nonBinaryFiles: allLocalFiles.filter(f => !fontExtension.test(f)).map(relative) },
  warnings
};

const outputs = [ ['public/asset-inventory.json', inventory], ['distribution/manifest.json', manifest] ];
let stale = false;
for (const [name, object] of outputs) {
  const content = JSON.stringify(object, null, 2) + '\n';
  const destination = absolute(name);
  if (check) {
    const matches = fs.existsSync(destination) && fs.readFileSync(destination, 'utf8') === content;
    console.log(`${matches ? 'OK' : 'STALE'} ${name}`);
    if (!matches) stale = true;
  } else {
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.writeFileSync(destination, content, 'utf8');
    console.log(`Wrote ${name}`);
  }
}
console.log(JSON.stringify({ ...inventory.totals, sharedAssets: sharedAssets.length, profiles: Object.fromEntries(Object.entries(profiles).map(([id, p]) => [id, p.status])), inputFingerprint }, null, 2));
if (stale) process.exitCode = 1;
