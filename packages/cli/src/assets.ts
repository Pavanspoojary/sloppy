/**
 * `sloppy assets`: keep photography honest. Photos go in a manifest (sloppy.assets.json)
 * with a source, licence and credit. Placeholder hosts are refused at entry time, and
 * `check` reports any image in source that is a placeholder, unlicensed or missing.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  PHOTO_HOSTS,
  PLACEHOLDER_HOSTS,
  checkAssetManifest,
  scanAssets,
  type AssetFinding,
  type AssetManifestEntry
} from '@sloppy-ai/core';
import { readJsonFile, writeJsonFile } from './gate-core.js';

export const MANIFEST_FILE = 'sloppy.assets.json';

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function hostIn(host: string, list: string[]): boolean {
  return list.some(candidate => host === candidate || host.endsWith(`.${candidate}`));
}

export function readManifest(cwd: string): { entries: AssetManifestEntry[]; error?: string } {
  const read = readJsonFile<AssetManifestEntry[]>(path.join(cwd, MANIFEST_FILE));
  if (read.error) return { entries: [], error: read.error };
  if (read.value !== undefined && !Array.isArray(read.value)) return { entries: [], error: `${MANIFEST_FILE} must be a JSON array.` };
  return { entries: read.value ?? [] };
}

export function initManifest(cwd: string): 'created' | 'exists' {
  const file = path.join(cwd, MANIFEST_FILE);
  if (fs.existsSync(file)) return 'exists';
  writeJsonFile(file, []);
  return 'created';
}

/** Adds one photo. Refuses placeholders and any entry without a licence and credit. */
export function addAsset(
  cwd: string,
  entry: { url: string; source?: string; license?: string; credit?: string }
): { ok: true } | { ok: false; reason: string } {
  const host = hostOf(entry.url);
  if (!host) return { ok: false, reason: 'The URL is not valid. Use the full https:// address of the photo.' };
  if (hostIn(host, PLACEHOLDER_HOSTS)) return { ok: false, reason: `${host} serves placeholder images. Use a real photograph.` };
  if (!entry.license?.trim()) return { ok: false, reason: 'A licence is required, for example "Unsplash License".' };
  if (!entry.credit?.trim()) return { ok: false, reason: 'A credit line is required.' };
  const { entries, error } = readManifest(cwd);
  if (error) return { ok: false, reason: error };
  if (entries.some(e => e.url === entry.url)) return { ok: false, reason: 'That URL is already in the manifest.' };
  const photoHost = hostIn(host, PHOTO_HOSTS);
  const next = [...entries, { ...entry, source: entry.source ?? (photoHost ? host : undefined) }];
  writeJsonFile(path.join(cwd, MANIFEST_FILE), next);
  return { ok: true };
}

/** Resolves an image reference against the filesystem: `/x.png` is under public/ or the root. */
export function localExistsFor(cwd: string, file: string): (url: string) => boolean {
  return (url: string) => {
    const clean = url.split(/[?#]/)[0];
    const candidates = clean.startsWith('/')
      ? [path.join(cwd, 'public', clean), path.join(cwd, clean)]
      : [path.resolve(path.dirname(file), clean)];
    return candidates.some(candidate => fs.existsSync(candidate));
  };
}

export interface AssetCheckResult {
  findings: AssetFinding[];
  files: number;
  manifestEntries: number;
}

export function checkAssets(files: string[], cwd: string): AssetCheckResult {
  const { entries, error } = readManifest(cwd);
  const findings: AssetFinding[] = [];
  if (error) {
    findings.push({ id: 'GATE-ASSET-MISSING', severity: 'high', file: MANIFEST_FILE, line: 1, message: error, recommendation: 'Fix the manifest JSON or delete it and run `sloppy assets init`.' });
  }
  findings.push(...checkAssetManifest(entries, MANIFEST_FILE));
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    const display = path.relative(cwd, file) || file;
    findings.push(...scanAssets(display, text, { manifest: entries, localExists: localExistsFor(cwd, file) }));
  }
  return { findings, files: files.length, manifestEntries: entries.length };
}
