/**
 * Image provenance checks for source files. Real photography needs a licence and a
 * credit; placeholder services and missing files are defects the eye forgives too
 * easily in a screenshot.
 */

export interface AssetManifestEntry {
  url: string;
  source?: string;
  license?: string;
  credit?: string;
}

export interface AssetFinding {
  id: 'GATE-ASSET-PLACEHOLDER' | 'GATE-ASSET-UNLICENSED' | 'GATE-ASSET-CREDIT' | 'GATE-ASSET-MISSING';
  severity: 'critical' | 'high' | 'medium' | 'low';
  file: string;
  line: number;
  message: string;
  recommendation: string;
}

/** Hosts that serve stand-in images. A page using them is not finished. */
export const PLACEHOLDER_HOSTS = [
  'picsum.photos',
  'placehold.co',
  'placehold.it',
  'placeholder.com',
  'via.placeholder.com',
  'placeimg.com',
  'dummyimage.com',
  'loremflickr.com',
  'fakeimg.pl',
  'placekitten.com',
  'placebear.com'
];

/** Hosts that serve real photography. Using one requires a manifest entry with a licence and credit. */
export const PHOTO_HOSTS = ['images.unsplash.com', 'plus.unsplash.com', 'images.pexels.com', 'upload.wikimedia.org', 'images.ctfassets.net', 'cdn.shopify.com'];

const IMAGE_EXTENSION = /\.(avif|bmp|gif|jpe?g|png|svg|webp)(?:[?#]|$)/i;

interface ImageReference {
  url: string;
  line: number;
}

function lineOf(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) if (text.charCodeAt(i) === 10) line += 1;
  return line;
}

/** Finds `src` attributes and CSS `url()` references that point at images. */
export function extractImageReferences(text: string): ImageReference[] {
  const refs: ImageReference[] = [];
  const srcPattern = /\bsrc\s*[=:]\s*\{?\s*["'`]([^"'`\s}]+)["'`]/g;
  const cssPattern = /url\(\s*["']?([^"')\s]+)["']?\s*\)/g;
  for (const pattern of [srcPattern, cssPattern]) {
    for (const match of text.matchAll(pattern)) {
      const url = match[1];
      if (!url || url.startsWith('data:')) continue;
      const isRemote = /^https?:\/\//i.test(url);
      const isLocal = url.startsWith('/') || url.startsWith('./') || url.startsWith('../') || url.startsWith('assets/') || url.startsWith('public/');
      if (!isRemote && !isLocal) continue;
      if (pattern === cssPattern && !IMAGE_EXTENSION.test(url)) continue;
      refs.push({ url, line: lineOf(text, match.index ?? 0) });
    }
  }
  return refs;
}

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function hostMatches(host: string, list: string[]): boolean {
  return list.some(candidate => host === candidate || host.endsWith(`.${candidate}`));
}

/**
 * Checks manifest entries: each photo needs a licence and a credit line, otherwise
 * the page is publishing images it cannot justify.
 */
export function checkAssetManifest(manifest: AssetManifestEntry[], file = 'sloppy.assets.json'): AssetFinding[] {
  const findings: AssetFinding[] = [];
  for (const entry of manifest) {
    const missing = [!entry.license && 'license', !entry.credit && 'credit'].filter(Boolean) as string[];
    if (missing.length) {
      findings.push({
        id: 'GATE-ASSET-CREDIT',
        severity: 'medium',
        file,
        line: 1,
        message: `Photo ${entry.url} has no ${missing.join(' or ')}.`,
        recommendation: 'Add a licence (e.g. "Unsplash License") and a one-line credit for every photo in the manifest.'
      });
    }
  }
  return findings;
}

/**
 * Scans one source file. `manifest` lists approved photo URLs. `localExists` lets the
 * caller confirm local image paths against the filesystem; omit it to skip that check.
 */
export function scanAssets(
  file: string,
  text: string,
  options: { manifest?: AssetManifestEntry[]; localExists?: (url: string) => boolean } = {}
): AssetFinding[] {
  const findings: AssetFinding[] = [];
  const approved = new Set((options.manifest ?? []).map(entry => entry.url));
  for (const ref of extractImageReferences(text)) {
    if (/^https?:\/\//i.test(ref.url)) {
      const host = hostOf(ref.url);
      if (!host) continue;
      const isImage = IMAGE_EXTENSION.test(ref.url) || hostMatches(host, PHOTO_HOSTS) || hostMatches(host, PLACEHOLDER_HOSTS);
      if (!isImage) continue;
      if (hostMatches(host, PLACEHOLDER_HOSTS)) {
        findings.push({
          id: 'GATE-ASSET-PLACEHOLDER',
          severity: 'high',
          file,
          line: ref.line,
          message: `Image served by placeholder host ${host}.`,
          recommendation: 'Replace it with a real photograph from the manifest, or a local brand mark. Placeholder images look finished in a screenshot and are not.'
        });
      } else if (!approved.has(ref.url)) {
        findings.push({
          id: 'GATE-ASSET-UNLICENSED',
          severity: 'medium',
          file,
          line: ref.line,
          message: `Remote image ${ref.url} is not listed in the asset manifest.`,
          recommendation: 'Add the URL to sloppy.assets.json with its licence and credit, or host the file locally.'
        });
      }
    } else if (options.localExists && !options.localExists(ref.url)) {
      findings.push({
        id: 'GATE-ASSET-MISSING',
        severity: 'high',
        file,
        line: ref.line,
        message: `Local image ${ref.url} does not exist.`,
        recommendation: 'Fix the path or add the file. A broken image in a screenshot is a visible defect.'
      });
    }
  }
  return findings;
}
