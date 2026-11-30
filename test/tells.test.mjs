import test from 'node:test';
import assert from 'node:assert/strict';
import { auditTellSnapshot, rgbToHsl, runTellAudit } from '../packages/verify/tells.mjs';

const clean = {
  viewport: { width: 1440, height: 900 },
  textGradients: [],
  gradients: [{ selector: '.hero', purple: false }],
  radii: [{ radius: 6, count: 2, selector: '.card' }],
  backdropBlur: 1,
  glows: [],
  accents: [{ selector: 'button', color: 'rgb(20, 120, 90)', hue: 150, saturation: 0.5, lightness: 0.35 }],
  cardRows: [],
  ground: { luminance: 0.95, alpha: 1 }
};

test('clean snapshot produces no tells', () => {
  const result = auditTellSnapshot(clean);
  assert.equal(result.findings.length, 0);
  assert.equal(result.ok, true);
  assert.ok(result.checked.includes('radius uniformity'));
});

test('gradient text and purple gradient are reported as rendered tells', () => {
  const result = auditTellSnapshot({
    ...clean,
    textGradients: [{ selector: 'h1' }],
    gradients: [{ selector: '.hero', purple: true }]
  });
  const rules = result.findings.map((finding) => finding.rule);
  assert.deepEqual(rules.sort(), ['tells.gradientText', 'tells.purpleGradient']);
  const gradient = result.findings.find((finding) => finding.rule === 'tells.gradientText');
  assert.equal(gradient.evidence.kind, 'computed-style');
  assert.equal(gradient.objective, false);
});

test('emerald cluster needs a dark ground and two accents, and honours declared accents', () => {
  const emerald = [
    { selector: 'button.primary', color: 'rgb(16, 185, 129)', hue: 156, saturation: 0.72, lightness: 0.39 },
    { selector: 'a.nav', color: 'rgb(5, 150, 105)', hue: 160, saturation: 0.84, lightness: 0.3 }
  ];
  const dark = { ...clean, ground: { luminance: 0.02, alpha: 1 }, accents: emerald };
  assert.equal(auditTellSnapshot(dark).findings[0].rule, 'tells.emeraldAccent');
  assert.equal(auditTellSnapshot({ ...dark, ground: { luminance: 0.9, alpha: 1 } }).findings.length, 0);
  assert.equal(auditTellSnapshot(dark, { allowAccents: ['rgb(16, 185, 129)', 'rgb(5, 150, 105)'] }).findings.length, 0);
});

test('uniform radius, blur overuse, glows, and card rows are capped to one finding each', () => {
  const result = auditTellSnapshot({
    ...clean,
    radii: [{ radius: 16, count: 9, selector: '.card' }, { radius: 16, count: 4, selector: '.panel' }],
    backdropBlur: 5,
    blurSelector: '.glass',
    glows: [{ selector: '.card', blur: 40 }, { selector: '.cta', blur: 32 }, { selector: '.badge', blur: 28 }],
    cardRows: [
      { selector: '.features', count: 3, width: 320, height: 220 },
      { selector: '.pricing', count: 3, width: 300, height: 400 }
    ]
  });
  const rules = result.findings.map((finding) => finding.rule);
  assert.equal(rules.filter((rule) => rule === 'tells.radiusUniformity').length, 1);
  assert.equal(rules.filter((rule) => rule === 'tells.blurOveruse').length, 1);
  assert.equal(rules.filter((rule) => rule === 'tells.glowShadow').length, 1);
  assert.equal(rules.filter((rule) => rule === 'tells.uniformCardRow').length, 2);
  assert.equal(result.ok, true, 'craft tells do not fail the verification gate');
  assert.equal(result.clean, false);
});

test('rgbToHsl maps the purple and emerald bands', () => {
  assert.ok(rgbToHsl([139, 92, 246]).hue > 250 && rgbToHsl([139, 92, 246]).hue < 300);
  assert.ok(rgbToHsl([16, 185, 129]).hue > 140 && rgbToHsl([16, 185, 129]).hue < 175);
  assert.equal(rgbToHsl([128, 128, 128]).saturation, 0);
});

test('a source file is not silently reported as a pass', async () => {
  const result = await runTellAudit('src/App.tsx');
  assert.equal(result.ok, false);
  assert.match(result.unavailable, /require a URL/);
  assert.equal(result.findings.length, 0);
});

test('rendered checks cover desktop, tablet, and phone in one browser session', async () => {
  const visited = [];
  const page = {
    setViewportSize: async (viewport) => visited.push(viewport.width),
    goto: async () => {},
    waitForTimeout: async () => {},
    evaluate: async () => clean,
    close: async () => {}
  };
  const browser = { newPage: async () => page };
  const result = await runTellAudit('https://example.test', { browser });
  assert.deepEqual(visited, [1440, 768, 390]);
  assert.equal(result.advisory, true);
  assert.equal(result.findings.length, 0);
});

test('declared hex brand colors match their rendered rgb values', () => {
  const result = auditTellSnapshot({
    ...clean,
    ground: { luminance: 0.02, alpha: 1 },
    accents: [
      { selector: 'button', color: 'rgb(16, 185, 129)', hue: 156, saturation: 0.72, lightness: 0.39 },
      { selector: 'a', color: 'rgb(5, 150, 105)', hue: 160, saturation: 0.84, lightness: 0.3 }
    ]
  }, { allowAccents: ['#10b981', '#059669'] });
  assert.equal(result.findings.some((finding) => finding.rule === 'tells.emeraldAccent'), false);
});
