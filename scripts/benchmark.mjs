#!/usr/bin/env node
/**
 * Rule benchmark harness.
 *
 * Reports expected-positive regression hits and unlabelled detections. The
 * manifest has no exhaustive negative labels, so it cannot support precision
 * or false-positive claims.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditCode } from '../packages/core/dist/index.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = path.join(ROOT, 'benchmarks/manifest.json');

export function labelFixtures(manifest) {
  const rows = [];
  for (const fixture of manifest.fixtures) {
    const file = path.join(ROOT, fixture.path);
    const code = fs.readFileSync(file, 'utf8');
    const found = new Set(auditCode(code).violations.map((violation) => violation.type));
    rows.push({ fixture, code, found, expected: new Set(fixture.expected) });
  }

  const rules = new Map();
  for (const row of rows) {
    for (const rule of row.expected) {
      if (!rules.has(rule)) rules.set(rule, { positiveCases: 0, hits: 0, misses: 0, unlabelledDetections: 0 });
      const counts = rules.get(rule);
      counts.positiveCases += 1;
      if (row.found.has(rule)) counts.hits += 1;
      else counts.misses += 1;
    }
    for (const rule of row.found) if (!row.expected.has(rule)) {
      if (!rules.has(rule)) rules.set(rule, { positiveCases: 0, hits: 0, misses: 0, unlabelledDetections: 0 });
      rules.get(rule).unlabelledDetections += 1;
    }
  }

  return {
    rows,
    report: {
      type: 'expected-positive-regression-only',
      fixtures: manifest.fixtures.map(({ id }) => id),
      rules: [...rules.entries()].map(([rule, counts]) => ({ rule, ...counts }))
    },
    casesByFixture: rows.map((row) => ({
      id: row.fixture.id,
      expected: [...row.expected],
      found: [...row.found]
    }))
  };
}

function markdown(report, manifest, fixtures) {
  const law = [...report.rules].sort((a, b) => a.rule.localeCompare(b.rule));
  const lines = [
    '# Rule regression results',
    '',
    `Generated from \`benchmarks/manifest.json\` (updated ${manifest.updated}).`,
    '',
    `${fixtures} fixtures. This is a regression report, not an effectiveness benchmark.`,
    'Only expected-positive cases are labeled. Other detections are unlabelled, not',
    'false positives. This report cannot measure precision.',
    '',
    '| Rule | Expected positives | Caught | Missed | Unlabelled detections |',
    '| :--- | ---: | ---: | ---: | ---: |',
    ...law.map((row) => `| \`${row.rule}\` | ${row.positiveCases} | ${row.hits} | ${row.misses} | ${row.unlabelledDetections} |`),
    '',
    'Reproduce with `npm run bench:rules`.',
    ''
  ];
  return lines.join('\n');
}

function escapeHtml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function gallery(rows) {
  const cards = rows.map(({ fixture, code, found, expected }) => {
    const chips = [...new Set([...expected, ...found])].map((rule) => {
      const state = expected.has(rule) && found.has(rule) ? 'hit' : expected.has(rule) ? 'miss' : 'extra';
      return `<span class="chip ${state}">${rule}${state === 'extra' ? ' (unexpected)' : ''}</span>`;
    }).join('');
    return `<article>
  <h2>${fixture.id}</h2>
  <p class="meta">${fixture.pageType} · ${fixture.condition} · ${fixture.stack}</p>
  <div class="chips">${chips}</div>
  <details><summary>Source specimen</summary><pre><code>${escapeHtml(code.slice(0, 6000))}</code></pre></details>
</article>`;
  }).join('\n');

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sloppy rule benchmark specimens</title>
<style>
  :root { color-scheme: light dark; }
  body { font: 15px/1.55 ui-sans-serif, system-ui, sans-serif; margin: 40px auto; max-width: 980px; padding: 0 24px; }
  h1 { font-size: 28px; margin-bottom: 4px; }
  .note { color: #666; margin-top: 0; }
  article { border: 1px solid #d8d8d8; border-radius: 10px; padding: 18px 20px; margin: 18px 0; }
  h2 { font-size: 17px; margin: 0; font-family: ui-monospace, monospace; }
  .meta { color: #666; font-size: 13px; margin: 4px 0 10px; }
  .chip { display: inline-block; font: 12px ui-monospace, monospace; border: 1px solid; border-radius: 999px; padding: 1px 8px; margin: 0 6px 6px 0; }
  .hit { border-color: #2f855a; color: #2f855a; }
  .miss { border-color: #b7791f; color: #b7791f; }
  .extra { border-color: #c53030; color: #c53030; }
  pre { overflow: auto; background: rgba(127,127,127,.08); padding: 12px; border-radius: 8px; font-size: 12px; }
  code { font-family: ui-monospace, monospace; }
</style></head><body>
<h1>Sloppy rule benchmark specimens</h1>
<p class="note">${rows.length} regression fixtures, not rendered pages or exhaustive labels. Green: expected and found. Amber: expected, not found. Red: detected without a label, not a confirmed false positive. Reproduce with <code>npm run bench:rules</code>.</p>
${cards}
</body></html>
`;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  const { rows, report } = labelFixtures(manifest);
  const outJson = path.join(ROOT, 'benchmarks/rule-labels.json');
  const outMd = path.join(ROOT, 'benchmarks/results.md');
  fs.writeFileSync(outJson, `${JSON.stringify(report, null, 2)}\n`);
  fs.writeFileSync(outMd, markdown(report, manifest, manifest.fixtures.length));
  fs.writeFileSync(path.join(ROOT, 'benchmarks/gallery.html'), gallery(rows));
  console.log(`${manifest.fixtures.length} fixtures, ${report.rules.length} rules with expected or observed cases`);
  console.log('Regression results only; the manifest has no exhaustive negative labels.');
  console.log(`wrote benchmarks/rule-labels.json, benchmarks/results.md, benchmarks/gallery.html`);
}
