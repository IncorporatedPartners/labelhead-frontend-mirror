#!/usr/bin/env node
/**
 * FE-01 brand-canon lint — enforces two rules by machine, not vigilance:
 *
 *   1. NO MONOSPACE anywhere in src/ — no `font-mono` class, no `monospace`
 *      font-family, no "Geist Mono". (The `--font-mono` custom property is the
 *      neutralising alias to Inter and is allowed.) Enforced repo-wide; src/ is
 *      already clean, so any regression fails CI.
 *
 *   2. NO RAW HEX colors in FE-01-owned UI — use design tokens / CSS vars.
 *      Documented exception: src/lib/callRecordImage.ts (Canvas 2D renderer for
 *      the off-platform share image, where in-app tokens don't apply).
 *      Scoped to FE-01-owned files; widen HEX_SCOPE to all of src/ once the
 *      pre-existing repo-wide hex debt is cleaned (tracked separately).
 *
 * Dependency-free. Exits non-zero on any violation.  npm run lint:brand
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';

const ROOT = process.cwd();

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else acc.push(p);
  }
  return acc;
}

const rel = (p) => p.slice(ROOT.length + 1).split(sep).join('/');
const violations = [];

// ── Rule 1: monospace, repo-wide over src/ ───────────────────────────────────
const MONO = [
  { re: /\bfont-mono\b/, msg: 'Tailwind `font-mono` class' },
  { re: /monospace/i, msg: '`monospace` font-family' },
  { re: /Geist\s*Mono/i, msg: '"Geist Mono"' },
];
const MONO_ALLOW = /--font-mono\s*:/; // the neutralising alias definition

for (const file of walk(join(ROOT, 'src'))) {
  if (!/\.(tsx?|css)$/.test(file)) continue;
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (MONO_ALLOW.test(line)) return;
    for (const { re, msg } of MONO) {
      if (re.test(line)) violations.push(`${rel(file)}:${i + 1}  monospace — ${msg}`);
    }
  });
}

// ── Rule 2: raw hex in FE-01-owned files ─────────────────────────────────────
const HEX_SCOPE = [
  'src/components/competition',
  'src/pages/LabelPage.tsx',
  'src/pages/SettlementPage.tsx',
  'src/pages/StandingsPage.tsx',
  'src/pages/DraftPoolPage.tsx',
  'src/pages/AmendmentPage.tsx',
  'src/pages/NotificationsPage.tsx',
  'src/fixtures/competition.ts',
  'src/types/competition.ts',
];
const HEX_EXCEPTION = 'src/lib/callRecordImage.ts'; // documented Canvas 2D exception
const HEX = /#[0-9a-fA-F]{3,8}\b/;

const inScope = (r) => r !== HEX_EXCEPTION && HEX_SCOPE.some((s) => r === s || r.startsWith(s + '/'));

for (const file of walk(join(ROOT, 'src'))) {
  const r = rel(file);
  if (!/\.(tsx?|css)$/.test(file) || !inScope(r)) continue;
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    const m = line.match(HEX);
    if (m) violations.push(`${r}:${i + 1}  raw hex ${m[0]} — use a design token / CSS var`);
  });
}

// ── Report ───────────────────────────────────────────────────────────────────
if (violations.length) {
  console.error(`\n✗ Brand canon FAILED — ${violations.length} violation(s):\n`);
  violations.forEach((v) => console.error('  • ' + v));
  console.error('');
  process.exit(1);
}
console.log('✓ Brand canon passed — no monospace in src/, no raw hex in FE-01 UI (canvas renderer excepted).');
