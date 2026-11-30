import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeEvaluation } from '../packages/cli/dist/evaluate.js';
import { createFreshReviewPrompt } from '../packages/cli/dist/review.js';

test('evaluation reports blinded preferences and per-rule precision/recall without a composite score', () => {
  const result = summarizeEvaluation({
    pairs: [
      { id: 'p1', pageType: 'landing', picked: 'A', A: 'sloppy', B: 'baseline' },
      { id: 'p2', pageType: 'dashboard', picked: 'tie', A: 'baseline', B: 'sloppy' }
    ],
    rules: [{ rule: 'VIS-02', cases: [
      { expected: true, actual: true },
      { expected: false, actual: true },
      { expected: true, actual: false }
    ] }]
  });
  assert.deepEqual(result.pairs, { total: 2, sloppy: 1, baseline: 0, tie: 1, sloppyShareOfNonTies: 1 });
  assert.deepEqual(result.rules['VIS-02'], { tp: 1, fp: 1, tn: 0, fn: 1, precision: 0.5, recall: 0.5 });
  assert.equal('score' in result, false);
});

test('evaluation rejects incomplete labels instead of silently counting them', () => {
  assert.throws(() => summarizeEvaluation({ rules: [{ rule: 'VIS-02', cases: [{ expected: true }] }] }), /boolean expected and actual/);
});

test('fresh review prompt carries context, screenshots, and the advisory boundary', () => {
  const prompt = createFreshReviewPrompt({
    target: 'http://localhost:3000',
    brief: 'A clinic appointment site',
    designContract: '- brand-primary: #087f5b',
    screenshots: ['.sloppy/reviews/a/render-390.png'],
    findings: [{ rule: 'tells.uniformCardRow', message: 'Three equal cards.', evidence: { selector: '.cards', viewport: { width: 390, height: 844 } } }]
  });
  assert.match(prompt, /no access to the source code/);
  assert.match(prompt, /A clinic appointment site/);
  assert.match(prompt, /render-390.png/);
  assert.match(prompt, /advisory prompts, not verdicts/);
});
