import type { LookDefinition } from './index.js';

/**
 * A look is a palette. A material is everything a page needs to diverge from the
 * statistical default: type scale, radius, density, layout motif, one motion
 * contract, and a component identity. Structure is what makes two builds look
 * different; recolouring the same three-card grid does not.
 */
export interface LookMaterial {
  name: string;
  theme: 'light' | 'dark';
  description: string;
  accent: string;
  ground: string;
  surfaces: [string, string, string];
  border: string;
  text: string;
  textMuted: string;
  fontSans?: string;
  fontMono?: string;
  radius: number;
  typeScale: { display: number; heading: number; body: number; label: number };
  density: 'compact' | 'comfortable' | 'spacious';
  layoutMotif: string;
  componentIdentity: string;
  motion: { fast: number; base: number; slow: number; easeEnter: string; signature: string };
}

interface MaterialOverride {
  radius?: number;
  typeScale?: Partial<LookMaterial['typeScale']>;
  density?: LookMaterial['density'];
  layoutMotif?: string;
  componentIdentity?: string;
  motion?: Partial<LookMaterial['motion']>;
}

// Curated structure for the core looks. Refero-sourced looks fall back to their
// theme defaults until a human tunes them; a wrong guess is worse than a neutral one.
const MATERIAL_OVERRIDES: Record<string, MaterialOverride> = {
  minimal: {
    radius: 4,
    density: 'spacious',
    layoutMotif: 'single column, one focal proof, generous whitespace',
    componentIdentity: 'flat paper surfaces, hairline rules, no shadow',
    typeScale: { display: 64, heading: 36, body: 17, label: 12 }
  },
  linear: {
    radius: 8,
    density: 'compact',
    layoutMotif: 'dense hairline list with one pinned detail panel',
    componentIdentity: 'micro-borders, inset panels, signal-only accent',
    typeScale: { display: 52, heading: 30, body: 14, label: 12 },
    motion: { fast: 120, base: 200, slow: 320, signature: 'panel slide with content cross-fade' }
  },
  radix: {
    radius: 6,
    density: 'comfortable',
    layoutMotif: 'systematic grid, every cell the same rhythm',
    componentIdentity: 'neutral stepped surfaces, focus ring as the accent',
    typeScale: { display: 48, heading: 28, body: 15, label: 13 }
  },
  raycast: {
    radius: 10,
    density: 'compact',
    layoutMotif: 'command palette over dimmed content',
    componentIdentity: 'high-contrast rows, one warm signal, hard inner dividers',
    typeScale: { display: 44, heading: 26, body: 14, label: 11 },
    motion: { fast: 100, base: 180, slow: 260, signature: 'palette drop with row stagger' }
  },
  blueprint: {
    radius: 2,
    density: 'compact',
    layoutMotif: 'measured grid with labelled coordinates',
    componentIdentity: 'monospace labels, rule lines, cyan measurement marks',
    typeScale: { display: 46, heading: 26, body: 14, label: 11 }
  },
  glass: {
    radius: 14,
    density: 'comfortable',
    layoutMotif: 'one translucent sheet floating over a single photograph',
    componentIdentity: 'blur reserved for the overlay only, solid content beneath',
    typeScale: { display: 58, heading: 32, body: 16, label: 12 }
  },
  'dark-hero': {
    radius: 12,
    density: 'spacious',
    layoutMotif: 'full-bleed product frame, one accent signal',
    componentIdentity: 'true black ground, stepped dark surfaces, no glow',
    typeScale: { display: 68, heading: 34, body: 16, label: 12 }
  },
  stageshow: {
    radius: 10,
    density: 'comfortable',
    layoutMotif: 'grounded frame with asymmetric bento satellites and bleeds',
    componentIdentity: 'crisp 1px borders, stepped dark surfaces, living micro-interactions',
    typeScale: { display: 56, heading: 32, body: 15, label: 12 },
    motion: { fast: 120, base: 180, slow: 280, signature: 'snappy tactile micro-interaction with cause-driven entrance' }
  }
};

const THEME_DEFAULTS = {
  light: {
    radius: 6,
    density: 'comfortable' as const,
    typeScale: { display: 48, heading: 28, body: 16, label: 13 },
    layoutMotif: 'asymmetric split: one primary panel, one supporting detail',
    componentIdentity: 'quiet flat surfaces, hairline borders, single accent',
    motion: { fast: 150, base: 250, slow: 400, easeEnter: 'cubic-bezier(0.16, 1, 0.3, 1)', signature: 'state cross-fade' }
  },
  dark: {
    radius: 8,
    density: 'compact' as const,
    typeScale: { display: 56, heading: 30, body: 15, label: 12 },
    layoutMotif: 'stepped dark panels with one bleeding edge',
    componentIdentity: 'inset panels, strong surface steps, signal accent only',
    motion: { fast: 140, base: 220, slow: 360, easeEnter: 'cubic-bezier(0.16, 1, 0.3, 1)', signature: 'state cross-fade' }
  }
};

export function resolveMaterial(look: LookDefinition): LookMaterial {
  const base = THEME_DEFAULTS[look.theme];
  const override = MATERIAL_OVERRIDES[look.name] || {};
  return {
    name: look.name,
    theme: look.theme,
    description: look.description,
    accent: look.accent,
    ground: look.background,
    surfaces: [look.surface1, look.surface2, look.surface3],
    border: look.border,
    text: look.text,
    textMuted: look.textMuted,
    fontSans: look.fontSans,
    fontMono: look.fontMono,
    radius: override.radius ?? look.radius ?? base.radius,
    typeScale: { ...base.typeScale, ...(look.typeScale || {}), ...override.typeScale },
    density: override.density ?? look.density ?? base.density,
    layoutMotif: override.layoutMotif ?? look.layoutMotif ?? base.layoutMotif,
    componentIdentity: override.componentIdentity ?? look.componentIdentity ?? base.componentIdentity,
    motion: { ...base.motion, ...(look.motion || {}), ...override.motion }
  };
}

/**
 * Writes the material into DESIGN.md using the keys `parseDesignContract` reads,
 * so the scaffolded contract is enforced from the first scan instead of ignored.
 */
export function materialDesignMd(look: LookDefinition): string {
  const material = resolveMaterial(look);
  return `# DESIGN.md - Sloppy Design Contract (Token Lock)

Generated from the \`${material.name}\` material. Edit values, not structure:
\`sloppy check\` compares output against this file.

## Palette lock

- brand-primary: ${material.accent}
- color-ink: ${material.text}
- color-surface: ${material.ground}
- color-border: ${material.border}

## Typography lock

- heading-font: ${material.fontSans || 'ui-sans-serif, system-ui, sans-serif'}
- body-font: ${material.fontSans || 'ui-sans-serif, system-ui, sans-serif'}
- type-scale: display ${material.typeScale.display}px / heading ${material.typeScale.heading}px / body ${material.typeScale.body}px / label ${material.typeScale.label}px

## Surface lock

- radius: ${material.radius}px
- blur-cap: 2
- density: ${material.density}
- layout-motif: ${material.layoutMotif}
- component-identity: ${material.componentIdentity}

## Signature element

- signature: ${material.componentIdentity}

## Motion lock

- motion-fast: ${material.motion.fast}ms
- motion-base: ${material.motion.base}ms
- motion-slow: ${material.motion.slow}ms
- motion-max-feedback: 300ms
- motion-ease-enter: ${material.motion.easeEnter}
- motion-ease-exit: cubic-bezier(0.4, 0, 1, 1)
- motion-signature: ${material.motion.signature}
`;
}

export interface MaterialFingerprint {
  fontSans: string;
  accentHue: number;
  accentSaturation: number;
  groundLuminance: number;
  groundWarmth: number;
  radius: number;
  density: string;
  layoutMotif: string;
  theme: 'light' | 'dark';
}

export interface ConvergenceVerdict {
  cluster: string;
  reason: string;
}

export function parseHex(value: string): [number, number, number, number] | null {
  const hex = value.trim().replace(/^#/, '');
  if (!/^[0-9a-f]{3,8}$/i.test(hex)) return null;
  const expand = hex.length <= 4 ? [...hex].map((c) => c + c).join('') : hex;
  const [r, g, b] = [0, 2, 4].map((offset) => parseInt(expand.slice(offset, offset + 2), 16));
  const a = expand.length >= 8 ? parseInt(expand.slice(6, 8), 16) / 255 : 1;
  return [r, g, b, a];
}

export function hueSaturation([r, g, b]: [number, number, number]) {
  const red = r / 255, green = g / 255, blue = b / 255;
  const max = Math.max(red, green, blue), min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  const delta = max - min;
  if (!delta) return { hue: 0, saturation: 0, lightness };
  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  let hue;
  if (max === red) hue = ((green - blue) / delta) % 6;
  else if (max === green) hue = (blue - red) / delta + 2;
  else hue = (red - green) / delta + 4;
  hue *= 60;
  if (hue < 0) hue += 360;
  return { hue, saturation, lightness };
}

export function relativeLuminance([r, g, b]: [number, number, number]) {
  const channel = (v: number) => {
    const x = v / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  return channel(r) * 0.2126 + channel(g) * 0.7152 + channel(b) * 0.0722;
}

export function fingerprintLook(look: LookDefinition): MaterialFingerprint {
  const material = resolveMaterial(look);
  const accent = parseHex(material.accent) || [0, 0, 0, 1];
  const ground = parseHex(material.ground) || [255, 255, 255, 1];
  const accentHsl = hueSaturation([accent[0], accent[1], accent[2]]);
  const groundHsl = hueSaturation([ground[0], ground[1], ground[2]]);
  return {
    fontSans: (material.fontSans || 'system-ui').replace(/['"]/g, '').split(',')[0].trim(),
    accentHue: Math.round(accentHsl.hue),
    accentSaturation: Number(accentHsl.saturation.toFixed(2)),
    groundLuminance: Number(relativeLuminance([ground[0], ground[1], ground[2]]).toFixed(4)),
    groundWarmth: Math.round(groundHsl.hue),
    radius: material.radius,
    density: material.density,
    layoutMotif: material.layoutMotif,
    theme: material.theme
  };
}

/**
 * Flags a product identity that has landed on a known convergence cluster. This
 * is evidence, not a verdict: a declared brand can legitimately match one.
 */
export function assessConvergence(fingerprint: MaterialFingerprint): ConvergenceVerdict | null {
  const { accentHue, accentSaturation, groundLuminance, groundWarmth, fontSans, radius, theme } = fingerprint;
  const serif = /serif|georgia|times|playfair|instrument|garamond|fraunces/i.test(fontSans);
  const warmGround = groundWarmth >= 25 && groundWarmth <= 95;

  if (theme === 'dark' && accentHue >= 140 && accentHue <= 175 && accentSaturation >= 0.45 && groundLuminance < 0.06) {
    return { cluster: 'emerald-dark', reason: 'saturated emerald accent on a near-black ground is the current anti-purple default' };
  }
  if (accentHue >= 250 && accentHue <= 305 && accentSaturation >= 0.5 && groundLuminance < 0.1) {
    return { cluster: 'purple-gradient', reason: 'purple accent on a dark ground is the Gen-1 default' };
  }
  if (groundLuminance > 0.7 && warmGround && serif) {
    return { cluster: 'warm-paper-serif', reason: 'warm paper ground with a serif display face is the Gen-2 editorial default' };
  }
  if (groundLuminance < 0.01 && radius >= 16) {
    return { cluster: 'dark-void', reason: 'pure-black ground with large radius surfaces is the dark-void default' };
  }
  if (/^inter$/i.test(fontSans) && radius >= 12) {
    return { cluster: 'inter-everywhere', reason: 'Inter with a large uniform radius is the training-corpus default' };
  }
  return null;
}
