/**
 * Brief classification: maps a free-text product brief to a site kind, and the
 * policy that kind implies for effects, photography and colour theme.
 *
 * The kinds mirror the planning step other agent design skills use: decide what
 * sort of thing is being built before choosing any visual device. Effects (WebGL,
 * shaders, canvases) are only allowed where the subject calls for them.
 */

export const SITE_KINDS = ['software', 'gaming', 'tech', 'product', 'service', 'place'] as const;
export type SiteKind = (typeof SITE_KINDS)[number];

export interface KindPolicy {
  /** WebGL, shaders and 3D scenes may appear on this kind of site. */
  effectsAllowed: boolean;
  /** Real photography should lead the hero: the subject is physical. */
  photoFirst: boolean;
  /** Preferred theme. `either` means the deal may pick light or dark. */
  themeBias: 'light' | 'dark' | 'either';
}

export interface KindClassification {
  kind: SiteKind;
  confidence: 'high' | 'medium' | 'low';
  /** Keywords from the brief that voted for the chosen kind. */
  matched: string[];
  policy: KindPolicy;
}

const POLICY: Record<SiteKind, KindPolicy> = {
  software: { effectsAllowed: false, photoFirst: false, themeBias: 'either' },
  gaming: { effectsAllowed: true, photoFirst: false, themeBias: 'dark' },
  tech: { effectsAllowed: true, photoFirst: false, themeBias: 'dark' },
  product: { effectsAllowed: false, photoFirst: true, themeBias: 'light' },
  service: { effectsAllowed: false, photoFirst: true, themeBias: 'light' },
  place: { effectsAllowed: false, photoFirst: true, themeBias: 'light' }
};

// Ordered by priority: when two kinds tie, the earlier one wins. Place and service
// words are specific, so they beat the broad software and tech vocabulary.
const KEYWORDS: Record<SiteKind, string[]> = {
  gaming: ['game', 'gaming', 'arcade', 'esports', 'multiplayer', 'rpg', 'quest', 'leaderboard', 'controller', 'boss', 'level', 'speedrun', 'mmo', 'indie'],
  place: ['cafe', 'coffee', 'restaurant', 'bakery', 'bar', 'pub', 'hotel', 'resort', 'hostel', 'museum', 'gallery', 'park', 'venue', 'gym', 'bookshop', 'bookstore', 'brewery', 'winery', 'bistro', 'diner', 'spa', 'salon', 'town', 'city', 'island', 'kitchen', 'farm', 'school', 'library', 'club'],
  service: ['agency', 'consultancy', 'consulting', 'clinic', 'law', 'legal', 'accounting', 'accountant', 'plumber', 'plumbing', 'repair', 'repairs', 'cleaning', 'freelance', 'freelancer', 'coaching', 'therapy', 'therapist', 'insurance', 'booking', 'appointments', 'lawyer', 'dentist', 'tutoring', 'tutor', 'bureau', 'services', 'service', 'firm'],
  product: ['product', 'products', 'store', 'ecommerce', 'e-commerce', 'buy', 'sell', 'sneaker', 'sneakers', 'headphones', 'watch', 'watches', 'device', 'hardware', 'consumer', 'apparel', 'clothing', 'furniture', 'jewellery', 'jewelry', 'candle', 'candles', 'skincare', 'merch', 'gadget', 'gadgets', 'packaging', 'brand', 'boutique', 'shop'],
  tech: ['developer', 'developers', 'api', 'sdk', 'cli', 'devtools', 'infrastructure', 'cloud', 'open-source', 'opensource', 'ai', 'agent', 'agents', 'llm', 'database', 'observability', 'deploy', 'deployment', 'kubernetes', 'compiler', 'framework', 'library', 'engineering', 'code', 'terminal'],
  software: ['saas', 'app', 'apps', 'tool', 'tools', 'dashboard', 'workspace', 'editor', 'productivity', 'crm', 'admin', 'console', 'cockpit', 'platform', 'software', 'analytics', 'project', 'scheduler', 'invoice', 'invoices', 'billing', 'helpdesk', 'notes', 'todo', 'chat', 'mobile']
};

const PRIORITY: SiteKind[] = ['gaming', 'place', 'service', 'product', 'tech', 'software'];

function words(text: string): string[] {
  return text.toLowerCase().match(/[a-z][a-z-]*/g) ?? [];
}

/**
 * Compare by singular form so "cafes", "services" and "cafe" all match. Only the
 * sibilant plurals (-sses, -xes, -zes, -ches, -shes) take "es"; everything else drops "s".
 */
function stem(word: string): string {
  if (/(ss|x|z|ch|sh)es$/.test(word) && word.length > 4) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

export function classifyBrief(brief: string): KindClassification {
  const tokens = words(brief);
  const stems = new Set(tokens.map(stem));
  const scores = new Map<SiteKind, string[]>();

  for (const kind of PRIORITY) {
    const hits = [...new Set(KEYWORDS[kind].filter(keyword => stems.has(stem(keyword))))];
    scores.set(kind, hits);
  }

  let best: SiteKind = 'software';
  let bestHits: string[] = [];
  for (const kind of PRIORITY) {
    const hits = scores.get(kind) ?? [];
    if (hits.length > bestHits.length) {
      best = kind;
      bestHits = hits;
    }
  }

  const confidence: KindClassification['confidence'] = bestHits.length >= 2 ? 'high' : bestHits.length === 1 ? 'medium' : 'low';
  return { kind: best, confidence, matched: bestHits, policy: { ...POLICY[best] } };
}

export function policyFor(kind: SiteKind): KindPolicy {
  return { ...POLICY[kind] };
}

export function isSiteKind(value: string): value is SiteKind {
  return (SITE_KINDS as readonly string[]).includes(value);
}
