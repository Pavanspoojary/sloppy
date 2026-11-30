import { LOOKS, LookDefinition, getLook } from './index.js';
import { getNodeEnv } from '../node-env.js';

/**
 * Deals a small set of distinct looks for a project to choose from, avoiding the
 * ones dealt recently. History is a plain JSON array of look names, shared with
 * `getNextMaterial`, so both entry points agree on what was dealt last.
 *
 * Set SLOPPY_LOOK_HISTORY to a file path to share history across projects, so
 * two folders on the same machine do not keep receiving the same looks.
 */

export const DEAL_HISTORY_FILE = '.sloppy/dealt-looks.json';
export const DEAL_RECENT_WINDOW = 5;
const HISTORY_CAP = 20;

export interface DealOptions {
  /** How many looks to deal. Defaults to 3. */
  count?: number;
  /** Restrict to one theme. `either` or undefined allows both. */
  theme?: 'light' | 'dark' | 'either';
  /** Project directory used to find the history file. */
  cwd?: string;
  /** Explicit history file. Overrides SLOPPY_LOOK_HISTORY and the cwd default. */
  historyPath?: string;
  /** Source of randomness in [0, 1). Injectable so deals can be reproduced in tests. */
  rng?: () => number;
  /** Append the dealt names to history. Defaults to true. */
  record?: boolean;
  /** Keep looks whose accent sits in the loud violet band. Defaults to false. */
  allowLoudAccent?: boolean;
}

export function resolveHistoryPath(cwd: string = process.cwd(), explicit?: string): string | undefined {
  const { path } = getNodeEnv();
  if (!path) return undefined;
  if (explicit) return path.resolve(explicit);
  const shared = process.env.SLOPPY_LOOK_HISTORY;
  if (shared) return path.resolve(shared);
  return path.resolve(cwd, DEAL_HISTORY_FILE);
}

export function readDealHistory(historyPath: string | undefined): string[] {
  const { fs } = getNodeEnv();
  if (!fs || !historyPath || !fs.existsSync(historyPath)) return [];
  try {
    const data = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
    return Array.isArray(data) ? data.filter((name): name is string => typeof name === 'string') : [];
  } catch {
    return [];
  }
}

function writeDealHistory(historyPath: string, names: string[]): void {
  const { fs, path } = getNodeEnv();
  if (!fs || !path) return;
  try {
    fs.mkdirSync(path.dirname(historyPath), { recursive: true });
    fs.writeFileSync(historyPath, `${JSON.stringify(names, null, 2)}\n`);
  } catch {
    // A read-only sandbox should still deal looks; history simply does not persist.
  }
}

/** True when the accent is a saturated violet, the colour house rules rule out. */
export function isLoudAccent(hex: string): boolean {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return false;
  const value = match[1];
  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) return false;
  const lightness = (max + min) / 2;
  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  let hue: number;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  hue *= 60;
  if (hue < 0) hue += 360;
  return hue >= 255 && hue <= 310 && saturation >= 0.35;
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Choose names for a deal. Exported so the selection logic can be tested without I/O. */
export function selectDealNames(options: {
  count: number;
  recent: string[];
  theme?: DealOptions['theme'];
  allowLoudAccent?: boolean;
  rng?: () => number;
  looks?: Record<string, LookDefinition>;
}): string[] {
  const looks = options.looks ?? LOOKS;
  const rng = options.rng ?? Math.random;
  const eligible = Object.keys(looks).filter(name => {
    const look = looks[name];
    if (options.theme && options.theme !== 'either' && look.theme !== options.theme) return false;
    if (!options.allowLoudAccent && isLoudAccent(look.accent)) return false;
    return true;
  });
  const recentWindow = options.recent.slice(-DEAL_RECENT_WINDOW);
  const fresh = eligible.filter(name => !recentWindow.includes(name));
  // Fresh looks first, shuffled. If the pool is too small, top up with the least recently dealt.
  const chosen = shuffle(fresh, rng).slice(0, options.count);
  if (chosen.length < options.count) {
    const stale = eligible
      .filter(name => !chosen.includes(name))
      .sort((a, b) => recentWindow.lastIndexOf(a) - recentWindow.lastIndexOf(b));
    chosen.push(...stale.slice(0, options.count - chosen.length));
  }
  return chosen;
}

export function dealLooks(options: DealOptions = {}): LookDefinition[] {
  const count = Math.max(1, Math.min(options.count ?? 3, Object.keys(LOOKS).length));
  const historyPath = resolveHistoryPath(options.cwd, options.historyPath);
  const recent = readDealHistory(historyPath);
  const names = selectDealNames({
    count,
    recent,
    theme: options.theme,
    allowLoudAccent: options.allowLoudAccent,
    rng: options.rng
  });
  if (historyPath && options.record !== false) {
    const merged = [...recent.filter(name => !names.includes(name)), ...names].slice(-HISTORY_CAP);
    writeDealHistory(historyPath, merged);
  }
  return names.map(name => getLook(name));
}
