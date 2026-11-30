/**
 * Pure finish-gate logic: waivers, thresholds, round accounting, hook output and the
 * Claude Code Stop hook installer. The CLI gathers findings and calls these functions,
 * so the rules can be tested without a browser.
 */

import fs from 'node:fs';
import path from 'node:path';

export const SEVERITIES = ['low', 'medium', 'high', 'critical'] as const;
export type Severity = (typeof SEVERITIES)[number];
export type FailOn = Severity | 'none';

export const GATE_EXIT = { PASS: 0, FAIL: 1, SETUP: 3 } as const;

export const MAX_WAIVERS = 5;
export const MIN_WAIVER_REASON = 12;
export const DEFAULT_MAX_ROUNDS = 3;
export const HOOK_COMMAND = 'sloppy gate --hook';

export interface GateFinding {
  id: string;
  severity: Severity;
  file?: string;
  line?: number;
  message: string;
  recommendation?: string;
  /** Guards and gate integrity problems. These always block: no threshold, no waiver. */
  unwaivable?: boolean;
}

export interface Waiver {
  rule: string;
  file?: string;
  reason: string;
}

export interface GateConfig {
  maxRounds: number;
  failOn: FailOn;
  /** Path prefixes the agent must not edit during a build (vendored kits, shared assets). */
  protect: string[];
}

export interface GateState {
  round: number;
  status: 'pass' | 'fail' | 'open' | 'setup';
  updatedAt?: string;
}

export const DEFAULT_CONFIG: GateConfig = { maxRounds: DEFAULT_MAX_ROUNDS, failOn: 'high', protect: [] };

export function isSeverity(value: unknown): value is Severity {
  return typeof value === 'string' && (SEVERITIES as readonly string[]).includes(value);
}

export function parseConfig(raw: unknown): { config: GateConfig; problems: string[] } {
  const problems: string[] = [];
  const config: GateConfig = { ...DEFAULT_CONFIG, protect: [] };
  if (!raw || typeof raw !== 'object') return { config, problems };
  const data = raw as Record<string, unknown>;
  if (data.maxRounds !== undefined) {
    const value = Number(data.maxRounds);
    if (Number.isInteger(value) && value >= 1 && value <= 10) config.maxRounds = value;
    else problems.push('maxRounds must be an integer from 1 to 10');
  }
  if (data.failOn !== undefined) {
    if (data.failOn === 'none' || isSeverity(data.failOn)) config.failOn = data.failOn;
    else problems.push('failOn must be none, low, medium, high or critical');
  }
  if (data.protect !== undefined) {
    if (Array.isArray(data.protect) && data.protect.every(p => typeof p === 'string')) config.protect = data.protect as string[];
    else problems.push('protect must be an array of path prefixes');
  }
  return { config, problems };
}

/**
 * Validates waivers. A malformed entry or an oversized list becomes an unwaivable finding,
 * so a broken waiver file cannot quietly relax the gate.
 */
export function validateWaivers(raw: unknown): { waivers: Waiver[]; problems: GateFinding[] } {
  const problems: GateFinding[] = [];
  const waivers: Waiver[] = [];
  if (raw === undefined || raw === null) return { waivers, problems };
  if (!Array.isArray(raw)) {
    problems.push({
      id: 'GATE-WAIVER-INVALID',
      severity: 'high',
      file: '.sloppy/waivers.json',
      message: 'Waiver file must be a JSON array.',
      unwaivable: true
    });
    return { waivers, problems };
  }
  raw.forEach((entry, index) => {
    const item = (entry && typeof entry === 'object' ? entry : {}) as Partial<Waiver>;
    const rule = typeof item.rule === 'string' ? item.rule.trim() : '';
    const reason = typeof item.reason === 'string' ? item.reason.trim() : '';
    if (!rule || reason.length < MIN_WAIVER_REASON) {
      problems.push({
        id: 'GATE-WAIVER-INVALID',
        severity: 'high',
        file: '.sloppy/waivers.json',
        message: `Waiver #${index + 1} needs a rule and a reason of at least ${MIN_WAIVER_REASON} characters.`,
        recommendation: 'Say why the finding is acceptable here, or remove the waiver.',
        unwaivable: true
      });
      return;
    }
    waivers.push({ rule, file: typeof item.file === 'string' ? item.file : undefined, reason });
  });
  if (raw.length > MAX_WAIVERS) {
    problems.push({
      id: 'GATE-WAIVER-LIMIT',
      severity: 'high',
      file: '.sloppy/waivers.json',
      message: `${raw.length} waivers recorded; the limit is ${MAX_WAIVERS}.`,
      recommendation: 'Fix the findings instead of waiving them.',
      unwaivable: true
    });
  }
  return { waivers, problems };
}

export function meetsThreshold(severity: Severity, failOn: FailOn): boolean {
  if (failOn === 'none') return false;
  return SEVERITIES.indexOf(severity) >= SEVERITIES.indexOf(failOn);
}

/** A waiver file matches a finding on exact path or a trailing path segment, never a substring. */
export function fileMatches(findingFile: string | undefined, waiverFile: string | undefined): boolean {
  if (!waiverFile) return true;
  if (!findingFile) return false;
  return findingFile === waiverFile || findingFile.endsWith(`/${waiverFile}`);
}

export interface AppliedGate {
  blocking: GateFinding[];
  waived: Array<{ finding: GateFinding; waiver: Waiver }>;
}

/** Splits findings into blocking and waived. Unwaivable findings always block. */
export function applyWaivers(findings: GateFinding[], waivers: Waiver[], failOn: FailOn): AppliedGate {
  const blocking: GateFinding[] = [];
  const waived: AppliedGate['waived'] = [];
  for (const finding of findings) {
    if (finding.unwaivable) {
      blocking.push(finding);
      continue;
    }
    if (!meetsThreshold(finding.severity, failOn)) continue;
    const waiver = waivers.find(w => w.rule === finding.id && fileMatches(finding.file, w.file));
    if (waiver) waived.push({ finding, waiver });
    else blocking.push(finding);
  }
  return { blocking, waived };
}

export type Outcome = 'pass' | 'fail' | 'setup';

export interface Advance {
  state: GateState;
  /** Hook mode: true means block the turn from ending. */
  block: boolean;
  exit: number;
  label: 'PASS' | 'FAIL' | 'OPEN' | 'SETUP';
}

/**
 * Advances the round counter. Only hook runs count rounds, because a hook run is a
 * Stop attempt the agent could be made to repeat. A manual run reports without counting.
 * After maxRounds failing hook runs the gate stops blocking and reports OPEN, so the
 * user decides rather than the agent looping forever.
 */
export function advance(state: GateState, outcome: Outcome, opts: { hook: boolean; maxRounds: number; now?: string }): Advance {
  const now = opts.now ?? new Date().toISOString();
  if (outcome === 'pass') {
    return { state: { round: 0, status: 'pass', updatedAt: now }, block: false, exit: GATE_EXIT.PASS, label: 'PASS' };
  }
  if (outcome === 'setup') {
    return { state: { ...state, status: 'setup', updatedAt: now }, block: false, exit: GATE_EXIT.SETUP, label: 'SETUP' };
  }
  if (!opts.hook) {
    return { state: { ...state, status: 'fail', updatedAt: now }, block: false, exit: GATE_EXIT.FAIL, label: 'FAIL' };
  }
  const round = (state.round ?? 0) + 1;
  if (round >= opts.maxRounds) {
    return { state: { round, status: 'open', updatedAt: now }, block: false, exit: GATE_EXIT.FAIL, label: 'OPEN' };
  }
  return { state: { round, status: 'fail', updatedAt: now }, block: true, exit: GATE_EXIT.FAIL, label: 'FAIL' };
}

export function summarize(blocking: GateFinding[], limit = 12): string {
  const lines = blocking.slice(0, limit).map(f => {
    const where = f.file ? `${f.file}${f.line ? `:${f.line}` : ''}` : '(project)';
    const fix = f.recommendation ? ` Fix: ${f.recommendation}` : '';
    return `- [${f.id}] ${where} ${f.message}${fix}`;
  });
  if (blocking.length > limit) lines.push(`- ...and ${blocking.length - limit} more. Run \`sloppy gate\` for the full list.`);
  return lines.join('\n');
}

/** Hook output for a Stop hook. null lets the turn end. */
export function hookOutput(advanced: Advance, reason: string): string | null {
  if (!advanced.block) return null;
  return JSON.stringify({ decision: 'block', reason });
}

/** Changed files that fall under a protected prefix. Any hit is an unwaivable finding. */
export function kitEditFindings(changed: string[], protect: string[]): GateFinding[] {
  const prefixes = protect.map(p => p.replace(/^\.\//, '').replace(/\/+$/, '')).filter(Boolean);
  return changed
    .filter(file => prefixes.some(prefix => file === prefix || file.startsWith(`${prefix}/`)))
    .map(file => ({
      id: 'GATE-KIT-EDITED',
      severity: 'critical' as const,
      file,
      message: `Protected path ${file} was modified during the build.`,
      recommendation: 'Revert the change and build around it.',
      unwaivable: true
    }));
}

export function readJsonFile<T>(file: string): { value: T | undefined; error?: string } {
  if (!fs.existsSync(file)) return { value: undefined };
  try {
    return { value: JSON.parse(fs.readFileSync(file, 'utf8')) as T };
  } catch (error) {
    return { value: undefined, error: `${path.basename(file)} is not valid JSON: ${(error as Error).message}` };
  }
}

export function writeJsonFile(file: string, value: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

/**
 * Adds the gate's Stop hook to a Claude Code settings file, keeping every other hook.
 * Throws instead of overwriting a settings file it cannot parse. Idempotent.
 */
export function installStopHook(settingsFile: string, command = HOOK_COMMAND): 'installed' | 'exists' {
  let settings: Record<string, any> = {};
  if (fs.existsSync(settingsFile)) {
    const text = fs.readFileSync(settingsFile, 'utf8');
    try {
      settings = text.trim() ? JSON.parse(text) : {};
    } catch {
      throw new Error(`${settingsFile} is not valid JSON; fix it by hand, then run the install again.`);
    }
  }
  settings.hooks = settings.hooks && typeof settings.hooks === 'object' ? settings.hooks : {};
  const stop: Array<{ hooks?: Array<{ command?: string }> }> = Array.isArray(settings.hooks.Stop) ? settings.hooks.Stop : [];
  const present = stop.some(group => (group.hooks ?? []).some(h => h.command === command));
  if (present) return 'exists';
  stop.push({ hooks: [{ type: 'command', command } as { command?: string }] });
  settings.hooks.Stop = stop;
  writeJsonFile(settingsFile, settings);
  return 'installed';
}
