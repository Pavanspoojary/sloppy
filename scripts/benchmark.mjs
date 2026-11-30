#!/usr/bin/env node
/**
 * Rule benchmark harness.
 *
 * Turns the labelled fixtures in benchmarks/manifest.json into the evaluation
 * shape `sloppy eval` reads, then reports per-rule precision and recall. The
 * sample is small on purpose: every number below is quoted with its fixture
 * count so it cannot be mistaken for a calibrated quality benchmark.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditCode } from '../packages/core/dist/index.js';
import { summarizeEvaluation } from '../packages/cli/dist/evaluate.js';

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
    for (const rule of new Set([...row.expected, ...row.found])) {
      if (!rules.has(rule)) rules.set(rule, []);
      rules.get(rule).push({ expected: row.expected.has(rule), actual: row.found.has(rule), fixture: row.fixture.id });
    }
  }

  return {
    rows,
    evaluation: {
      pairs: [],
      rules: [...rules.entries()].map(([rule, cases]) => ({
        rule,
        cases: cases.map(({ expected, actual }) => ({ expected, actual }))
      }))
    },
    casesByFixture: rows.map((row) => ({
      id: row.fixture.id,
      expected: [...row.expected],
      found: [...row.found]
    }))
  };
}

function markdown(summary, manifest, fixtures) {
  const law = Object.entries(summary.rules).sort((a, b) => a[0].localeCompare(b[0]));
  const lines = [
    '# Rule benchmark results',
    '',
    `Generated from \`benchmarks/manifest.json\` (updated ${manifest.updated}).`,
    '',
    `${fixtures} labelled fixtures. This is a regression harness, not a calibrated`,
    'quality benchmark: precision and recall below cover only these fixtures, and a',
    'rule with no negative case cannot show a false-positive rate.',
    '',
    '| Rule | Precision | Recall | TP | FP | TN | FN |',
    '| :--- | :--- | :--- | :--- | :--- | :--- | :--- |',
    ...law.map(([rule, row]) => `| \`${rule}\` | ${row.precision ?? 'n/a'} | ${row.recall ?? 'n/a'} | ${row.tp} | ${row.fp} | ${row.tn} | ${row.fn} |`),
    '',
    'Reproduce with `npm run bench:rules`.',
    ''
  ];
  return lines.join('\n');
}

function escapeHtml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function gallery(rows, summary) {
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
<p class="note">${rows.length} labelled fixtures. Specimens, not rendered pages. Green: expected and found. Amber: expected, not found. Red: found without a label. Reproduce with <code>npm run bench:rules</code>.</p>
${cards}
</body></html>
`;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  const { rows, evaluation } = labelFixtures(manifest);
  const summary = summarizeEvaluation(evaluation);
  const outJson = path.join(ROOT, 'benchmarks/rule-labels.json');
  const outMd = path.join(ROOT, 'benchmarks/results.md');
  fs.writeFileSync(outJson, `${JSON.stringify(evaluation, null, 2)}\n`);
  fs.writeFileSync(outMd, markdown(summary, manifest, manifest.fixtures.length));
  fs.writeFileSync(path.join(ROOT, 'benchmarks/gallery.html'), gallery(rows, summary));
  const rules = Object.values(summary.rules);
  const precision = rules.map((row) => row.precision).filter((value) => value !== null);
  console.log(`${manifest.fixtures.length} fixtures, ${Object.keys(summary.rules).length} rules with cases`);
  console.log(`mean precision ${precision.length ? (precision.reduce((a, b) => a + b, 0) / precision.length).toFixed(3) : 'n/a'}`);
  console.log(`wrote benchmarks/rule-labels.json, benchmarks/results.md, benchmarks/gallery.html`);
}
