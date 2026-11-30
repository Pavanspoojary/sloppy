import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LOOKS,
  resolveMaterial,
  materialDesignMd,
  fingerprintLook,
  assessConvergence,
  parseDesignContract,
  getLook
} from '../packages/core/dist/index.js';

test('every look resolves a complete material', () => {
  for (const [key, look] of Object.entries(LOOKS)) {
    const material = resolveMaterial(look);
    assert.ok(material.radius >= 0 && material.radius <= 32, `${key} radius must be a sane pixel value`);
    assert.ok(material.typeScale.display > material.typeScale.heading, `${key} display must outrank heading`);
    assert.ok(material.typeScale.heading > material.typeScale.body, `${key} heading must outrank body`);
    assert.ok(['compact', 'comfortable', 'spacious'].includes(material.density), `${key} density must be a known value`);
    assert.ok(material.layoutMotif.length > 10, `${key} must name a layout motif`);
    assert.ok(material.componentIdentity.length > 10, `${key} must name a component identity`);
    assert.ok(material.motion.fast < material.motion.base && material.motion.base < material.motion.slow, `${key} motion scale must increase`);
  }
});

test('materials differ structurally, not only by colour', () => {
  const motifs = new Set(Object.values(LOOKS).map((look) => resolveMaterial(look).layoutMotif));
  const radii = new Set(Object.values(LOOKS).map((look) => resolveMaterial(look).radius));
  assert.ok(motifs.size >= 4, `expected structural motifs, found ${motifs.size}`);
  assert.ok(radii.size >= 3, `expected radius variety, found ${radii.size}`);
});

test('generated DESIGN.md round-trips through the design contract parser', () => {
  const look = getLook('linear');
  const contract = parseDesignContract(materialDesignMd(look));
  assert.equal(contract.brandAccent, look.accent);
  assert.equal(contract.radius, `${resolveMaterial(look).radius}px`);
  assert.equal(contract.motion?.fast, resolveMaterial(look).motion.fast);
  assert.equal(contract.motion?.base, resolveMaterial(look).motion.base);
  assert.equal(contract.motion?.slow, resolveMaterial(look).motion.slow);
  assert.ok(contract.fonts?.heading);
  assert.ok(contract.signature);
});

test('fingerprints are deterministic and name the known convergence clusters', () => {
  const first = fingerprintLook(getLook('dark-hero'));
  assert.deepEqual(first, fingerprintLook(getLook('dark-hero')));
  assert.equal(assessConvergence(first)?.cluster, 'emerald-dark');

  const minimal = assessConvergence(fingerprintLook(getLook('minimal')));
  assert.equal(minimal, null, 'a light neutral system must not be flagged');

  const fabricated = {
    fontSans: 'Inter',
    accentHue: 270,
    accentSaturation: 0.8,
    groundLuminance: 0.01,
    groundWarmth: 270,
    radius: 16,
    density: 'comfortable',
    layoutMotif: 'centered hero with three cards',
    theme: 'dark'
  };
  assert.equal(assessConvergence(fabricated)?.cluster, 'purple-gradient');
  assert.equal(assessConvergence({ ...fabricated, accentHue: 40, groundLuminance: 0.9, groundWarmth: 40, fontSans: 'Instrument Serif', theme: 'light' })?.cluster, 'warm-paper-serif');
});
