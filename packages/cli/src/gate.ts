/**
 * `sloppy gate`: the finish gate. Runs when an agent tries to end a turn (Stop hook)
 * or on demand. It collects findings from the audit, the guards and the asset check,
 * applies waivers, and either lets the turn end or sends the agent back to fix them.
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  checkAssetManifest,
  isSiteKind,
  policyFor,
  scanAssets,
  scanCheckerGaming,
  scanKindEffects,
  scanWebglCap,
  type AssetManifestEntry,
  type SiteKind
} from '@sloppy-ai/core';
import {
  advance,
  applyWaivers,
  installStopHook,
  hookOutput,
  kitEditFindings,
  parseConfig,
  readJsonFile,
  summarize,
  validateWaivers,
  writeJsonFile,
  DEFAULT_CONFIG,
  type GateFinding,
  type GateState,
  type Outcome
} from './gate-core.js';
import { BRIEF_FILE } from './brief.js';
import { localExistsFor } from './assets.js';

export const GATE_DIR = '.sloppy';
export const GATE_CONFIG_FILE = '.sloppy/gate.json';
export const GATE_WAIVERS_FILE = '.sloppy/waivers.json';
export const GATE_STATE_FILE = '.sloppy/gate-state.json';
export const ASSET_MANIFEST_FILE = 'sloppy.assets.json';
export const CLAUDE_SETTINGS_FILE = '.claude/settings.json';

export interface GateDeps {
  /** Changed source files, absolute paths. */
  changed: () => string[];
  /** Audit findings for one file, already mapped to GateFinding. */
  audit: (file: string) => GateFinding[];
  cwd?: string;
}

export interface GateRunResult {
  exit: number;
  label: 'PASS' | 'FAIL' | 'OPEN' | 'SETUP';
  blocking: GateFinding[];
  waivedCount: number;
  round: number;
  maxRounds: number;
}

function rel(cwd: string, file: string): string {
  return path.relative(cwd, file) || file;
}

/** Installs the Stop hook and writes a default gate config if none exists. */
export function installGate(cwd: string): string[] {
  const lines: string[] = [];
  const configPath = path.join(cwd, GATE_CONFIG_FILE);
  if (!fs.existsSync(configPath)) {
    writeJsonFile(configPath, { ...DEFAULT_CONFIG, protect: [] });
    lines.push(`created ${GATE_CONFIG_FILE}`);
  } else {
    lines.push(`kept existing ${GATE_CONFIG_FILE}`);
  }
  const result = installStopHook(path.join(cwd, CLAUDE_SETTINGS_FILE));
  lines.push(result === 'installed' ? `added Stop hook to ${CLAUDE_SETTINGS_FILE}` : `Stop hook already present in ${CLAUDE_SETTINGS_FILE}`);
  return lines;
}

export function runGate(args: string[], deps: GateDeps): GateRunResult {
  const cwd = deps.cwd ?? process.cwd();
  const hook = args.includes('--hook');
  const reset = args.includes('--reset');

  const configRead = readJsonFile<unknown>(path.join(cwd, GATE_CONFIG_FILE));
  const { config, problems: configProblems } = parseConfig(configRead.value);
  // The kind comes from `sloppy brief --write`. Without a brief, guards that depend on it are skipped.
  const briefRead = readJsonFile<{ kind?: unknown }>(path.join(cwd, BRIEF_FILE));
  const kindRaw = briefRead.value?.kind;
  const kind: SiteKind | undefined = typeof kindRaw === 'string' && isSiteKind(kindRaw) ? kindRaw : undefined;

  const waiverRead = readJsonFile<unknown>(path.join(cwd, GATE_WAIVERS_FILE));
  const { waivers, problems: waiverProblems } = validateWaivers(waiverRead.value);

  const stateRead = readJsonFile<GateState>(path.join(cwd, GATE_STATE_FILE));
  let state: GateState = reset || !stateRead.value ? { round: 0, status: 'pass' } : stateRead.value;

  const findings: GateFinding[] = [];
  for (const problem of configProblems) {
    findings.push({ id: 'GATE-CONFIG-INVALID', severity: 'high', file: GATE_CONFIG_FILE, message: problem, unwaivable: true });
  }
  if (configRead.error) findings.push({ id: 'GATE-CONFIG-INVALID', severity: 'high', file: GATE_CONFIG_FILE, message: configRead.error, unwaivable: true });
  if (waiverRead.error) findings.push({ id: 'GATE-WAIVER-INVALID', severity: 'high', file: GATE_WAIVERS_FILE, message: waiverRead.error, unwaivable: true });
  findings.push(...waiverProblems);

  const changed = deps.changed();
  const sources = changed.map(file => ({ file, text: fs.readFileSync(file, 'utf8') }));

  const manifestRead = readJsonFile<AssetManifestEntry[]>(path.join(cwd, ASSET_MANIFEST_FILE));
  const manifest = Array.isArray(manifestRead.value) ? manifestRead.value : [];
  if (manifestRead.error) findings.push({ id: 'GATE-ASSET-MANIFEST', severity: 'high', file: ASSET_MANIFEST_FILE, message: manifestRead.error, unwaivable: true });
  findings.push(...checkAssetManifest(manifest, ASSET_MANIFEST_FILE));

  const policy = kind ? policyFor(kind) : undefined;
  for (const { file, text } of sources) {
    const display = rel(cwd, file);
    findings.push(...deps.audit(file).map(f => ({ ...f, file: f.file ?? display })));
    findings.push(...scanCheckerGaming(display, text));
    if (policy) findings.push(...scanKindEffects(display, text, policy, kind));
    findings.push(...scanAssets(display, text, { manifest, localExists: localExistsFor(cwd, file) }));
  }
  findings.push(...scanWebglCap(sources.map(({ file, text }) => ({ file: rel(cwd, file), text }))));
  findings.push(...kitEditFindings(changed.map(f => rel(cwd, f)), config.protect));

  const applied = applyWaivers(findings, waivers, config.failOn);
  const outcome: Outcome = applied.blocking.length === 0 ? 'pass' : 'fail';
  const next = advance(state, outcome, { hook, maxRounds: config.maxRounds });
  state = next.state;
  writeJsonFile(path.join(cwd, GATE_STATE_FILE), state);

  const result: GateRunResult = {
    exit: next.exit,
    label: next.label,
    blocking: applied.blocking,
    waivedCount: applied.waived.length,
    round: state.round,
    maxRounds: config.maxRounds
  };

  if (hook) {
    const reason = [
      `The finish gate found ${applied.blocking.length} blocking issue(s) (round ${state.round} of ${config.maxRounds}).`,
      'Fix these before you finish. Do not add waivers to get past them.',
      summarize(applied.blocking)
    ].join('\n');
    const out = hookOutput(next, reason);
    if (out) process.stdout.write(`${out}\n`);
  }
  return result;
}
