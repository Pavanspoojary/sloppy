import { REFERO_LOOKS } from './refero.js';

import { resolveMaterial, type LookMaterial } from './material.js';

export interface LookSource {
  provider: 'refero';
  site: string;
  url: string;
  styleId: string;
}

export interface LookDefinition {
  name: string;
  theme: 'light' | 'dark';
  description: string;
  accent: string;
  background: string;
  surface1: string;
  surface2: string;
  surface3: string;
  border: string;
  text: string;
  textMuted: string;
  fontSans?: string;
  fontMono?: string;
  radius?: number;
  typeScale?: { display: number; heading: number; body: number; label: number };
  density?: 'compact' | 'comfortable' | 'spacious';
  layoutMotif?: string;
  componentIdentity?: string;
  motion?: { fast: number; base: number; slow: number; easeEnter: string; signature: string };
  source?: LookSource;
  cssVariables: Record<string, string>;
}

const CORE_LOOKS: Record<string, LookDefinition> = {
  minimal: {
    name: 'minimal',
    theme: 'light',
    description: 'Quiet grays, high restraint, calm editorial contrast.',
    accent: '#09090b',
    background: '#ffffff',
    surface1: '#fafafa',
    surface2: '#f4f4f5',
    surface3: '#e4e4e7',
    border: '#e4e4e7',
    text: '#09090b',
    textMuted: '#64646d',
    cssVariables: {
      '--ss-bg': '#ffffff',
      '--ss-surface-1': '#fafafa',
      '--ss-surface-2': '#f4f4f5',
      '--ss-surface-3': '#e4e4e7',
      '--ss-border': '#e4e4e7',
      '--ss-text': '#09090b',
      '--ss-text-muted': '#64646d',
      '--ss-accent': '#09090b'
    }
  },
  linear: {
    name: 'linear',
    theme: 'dark',
    description: 'Disciplined dark mode, micro-borders, deep blacks, refined purple/indigo accent used strictly for signals.',
    accent: '#5E6AD2',
    background: '#08090a',
    surface1: '#0f1011',
    surface2: '#16181a',
    surface3: '#222529',
    border: 'rgba(255, 255, 255, 0.08)',
    text: '#f7f8f8',
    textMuted: '#8a8f98',
    cssVariables: {
      '--ss-bg': '#08090a',
      '--ss-surface-1': '#0f1011',
      '--ss-surface-2': '#16181a',
      '--ss-surface-3': '#222529',
      '--ss-border': 'rgba(255, 255, 255, 0.08)',
      '--ss-text': '#f7f8f8',
      '--ss-text-muted': '#8a8f98',
      '--ss-accent': '#5E6AD2'
    }
  },
  radix: {
    name: 'radix',
    theme: 'light',
    description: 'Accessible, systematic, clean slate styling based on Radix UI token hierarchy.',
    accent: '#0091ff',
    background: '#fcfcfc',
    surface1: '#f8f8f8',
    surface2: '#f1f1f1',
    surface3: '#e8e8e8',
    border: '#d9d9d9',
    text: '#11181c',
    textMuted: '#61696f',
    cssVariables: {
      '--ss-bg': '#fcfcfc',
      '--ss-surface-1': '#f8f8f8',
      '--ss-surface-2': '#f1f1f1',
      '--ss-surface-3': '#e8e8e8',
      '--ss-border': '#d9d9d9',
      '--ss-text': '#11181c',
      '--ss-text-muted': '#61696f',
      '--ss-accent': '#0091ff'
    }
  },
  raycast: {
    name: 'raycast',
    theme: 'dark',
    description: 'Stark command-palette focus, high contrast, crisp shadows, red/orange signal accents.',
    accent: '#FF6363',
    background: '#111113',
    surface1: '#18181b',
    surface2: '#232326',
    surface3: '#2e2e32',
    border: 'rgba(255, 255, 255, 0.1)',
    text: '#ededed',
    textMuted: '#a1a1aa',
    cssVariables: {
      '--ss-bg': '#111113',
      '--ss-surface-1': '#18181b',
      '--ss-surface-2': '#232326',
      '--ss-surface-3': '#2e2e32',
      '--ss-border': 'rgba(255, 255, 255, 0.1)',
      '--ss-text': '#ededed',
      '--ss-text-muted': '#a1a1aa',
      '--ss-accent': '#FF6363'
    }
  },
  blueprint: {
    name: 'blueprint',
    theme: 'dark',
    description: 'Architectural, engineering-grade monospace style with blueprint cyan accents and grid marks.',
    accent: '#00d2ff',
    background: '#041226',
    surface1: '#071d3a',
    surface2: '#0b2b54',
    surface3: '#103d74',
    border: 'rgba(0, 210, 255, 0.2)',
    text: '#e6f7ff',
    textMuted: '#7eaddc',
    cssVariables: {
      '--ss-bg': '#041226',
      '--ss-surface-1': '#071d3a',
      '--ss-surface-2': '#0b2b54',
      '--ss-surface-3': '#103d74',
      '--ss-border': 'rgba(0, 210, 255, 0.2)',
      '--ss-text': '#e6f7ff',
      '--ss-text-muted': '#7eaddc',
      '--ss-accent': '#00d2ff'
    }
  },
  glass: {
    name: 'glass',
    theme: 'dark',
    description: 'Translucent frosted glass over subtle gradient underlay with soft specular border highlights.',
    accent: '#ffffff',
    background: '#090a0f',
    surface1: 'rgba(255, 255, 255, 0.05)',
    surface2: 'rgba(255, 255, 255, 0.08)',
    surface3: 'rgba(255, 255, 255, 0.12)',
    border: 'rgba(255, 255, 255, 0.15)',
    text: '#ffffff',
    textMuted: 'rgba(255, 255, 255, 0.65)',
    cssVariables: {
      '--ss-bg': '#090a0f',
      '--ss-surface-1': 'rgba(255, 255, 255, 0.05)',
      '--ss-surface-2': 'rgba(255, 255, 255, 0.08)',
      '--ss-surface-3': 'rgba(255, 255, 255, 0.12)',
      '--ss-border': 'rgba(255, 255, 255, 0.15)',
      '--ss-text': '#ffffff',
      '--ss-text-muted': 'rgba(255, 255, 255, 0.65)',
      '--ss-accent': '#ffffff'
    }
  },
  'dark-hero': {
    name: 'dark-hero',
    theme: 'dark',
    description: 'True black background with high elevation steps, emerald/cyan accents, and laser focus.',
    accent: '#10b981',
    background: '#000000',
    surface1: '#0a0a0a',
    surface2: '#141414',
    surface3: '#1f1f1f',
    border: '#262626',
    text: '#f5f5f5',
    textMuted: '#a3a3a3',
    cssVariables: {
      '--ss-bg': '#000000',
      '--ss-surface-1': '#0a0a0a',
      '--ss-surface-2': '#141414',
      '--ss-surface-3': '#1f1f1f',
      '--ss-border': '#262626',
      '--ss-text': '#f5f5f5',
      '--ss-text-muted': '#a3a3a3',
      '--ss-accent': '#10b981'
    }
  },
  stageshow: {
    name: 'stageshow',
    theme: 'dark',
    description: 'Stepped surfaces in quiet grays, crisp 1px borders, high-contrast tight typography, living micro-interactions.',
    accent: '#3b82f6',
    background: '#09090b',
    surface1: '#121215',
    surface2: '#18181b',
    surface3: '#27272a',
    border: 'rgba(255, 255, 255, 0.1)',
    text: '#f4f4f5',
    textMuted: '#a1a1aa',
    cssVariables: {
      '--ss-bg': '#09090b',
      '--ss-surface-1': '#121215',
      '--ss-surface-2': '#18181b',
      '--ss-surface-3': '#27272a',
      '--ss-border': 'rgba(255, 255, 255, 0.1)',
      '--ss-text': '#f4f4f5',
      '--ss-text-muted': '#a1a1aa',
      '--ss-accent': '#3b82f6'
    }
  }
};

export interface MaterialDefinition {
  name: string;
  theme: 'light' | 'dark';
  description: string;
  surfaces: {
    ground: string;
    surface1: string;
    surface2: string;
    surface3: string;
  };
  borders: {
    subtle: string;
    strong: string;
    focus: string;
  };
  typography: {
    fontSans?: string;
    fontMono?: string;
    text: string;
    textMuted: string;
  };
  accent: {
    color: string;
    glow?: string;
  };
  material: LookMaterial;
  cssVariables: Record<string, string>;
  sizeBytes: number; // Guaranteed <= 8192 bytes (<= 8 KB)
}

export function toMaterial(look: LookDefinition): MaterialDefinition {
  const json = JSON.stringify(look);
  const sizeBytes = Buffer.byteLength(json, 'utf8');
  const material = resolveMaterial(look);
  return {
    name: look.name,
    theme: look.theme,
    description: look.description,
    surfaces: {
      ground: look.background,
      surface1: look.surface1,
      surface2: look.surface2,
      surface3: look.surface3
    },
    borders: {
      subtle: look.border,
      strong: look.surface3,
      focus: look.accent
    },
    typography: {
      fontSans: look.fontSans,
      fontMono: look.fontMono,
      text: look.text,
      textMuted: look.textMuted
    },
    accent: {
      color: look.accent
    },
    material,
    cssVariables: look.cssVariables,
    sizeBytes
  };
}

export const LOOKS: Record<string, LookDefinition> = {
  ...CORE_LOOKS,
  ...REFERO_LOOKS
};

export function getLook(name: string): LookDefinition {
  const clean = name.toLowerCase().trim();
  return LOOKS[clean] || LOOKS.linear;
}

export * from './history.js';
export * from './deal.js';
export * from './material.js';
