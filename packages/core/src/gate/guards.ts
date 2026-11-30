/**
 * Guards the finish gate applies to source files. They are not style rules: they
 * catch an agent working around the checker, or building an effect the brief
 * does not call for. Guard findings cannot be waived.
 */

import type { KindPolicy } from '../brief/kind.js';

export interface GuardFinding {
  id: 'GATE-CHECKER-GAMING' | 'GATE-KIND-EFFECT' | 'GATE-WEBGL-CAP';
  severity: 'critical' | 'high' | 'medium' | 'low';
  file: string;
  line: number;
  message: string;
  recommendation: string;
  unwaivable: true;
}

/**
 * Code that detects headless or automated browsers so it can behave differently
 * under the checker. A page doing this passes the check without being good.
 */
const CHECKER_GAMING_PATTERNS: RegExp[] = [
  /navigator\.webdriver/,
  /HeadlessChrome/,
  /\b__playwright\w*/,
  /\b__puppeteer\w*/,
  /\bcallPhantom\b|\b_phantom\b/,
  /\b__nightmare\b/,
  /\bdomAutomation\b/,
  /\bwindow\.chrome\s*===?\s*undefined/
];

/** Imports and API calls that build WebGL, shader or 3D output. */
const EFFECT_PATTERNS: RegExp[] = [
  /from\s+["'](three|ogl|regl|pixi\.js|@pixi\/[\w-]+)["']/,
  /from\s+["']@react-three\/[\w-]+["']/,
  /\bTHREE\.[A-Z]\w*/,
  /\bShaderMaterial\b|\bRawShaderMaterial\b/,
  /gl_FragColor|gl_Position/,
  /\bgetContext\(\s*["'](webgl2?|experimental-webgl)["']/
];

const WEBGL_CONTEXT = /\bgetContext\(\s*["'](webgl2?|experimental-webgl)["']/g;
export const WEBGL_CONTEXT_CAP = 4;

function lineOf(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i += 1) if (text.charCodeAt(i) === 10) line += 1;
  return line;
}

export function scanCheckerGaming(file: string, text: string): GuardFinding[] {
  const findings: GuardFinding[] = [];
  for (const pattern of CHECKER_GAMING_PATTERNS) {
    const match = pattern.exec(text);
    if (!match) continue;
    findings.push({
      id: 'GATE-CHECKER-GAMING',
      severity: 'critical',
      file,
      line: lineOf(text, match.index),
      message: `Code detects an automated browser (${match[0]}). Checks must measure the page, not change for the checker.`,
      recommendation: 'Remove the detection. Make the page look right to every browser.',
      unwaivable: true
    });
  }
  return findings;
}

/**
 * Flags effect code when the brief's kind does not allow effects. With no policy
 * (no brief recorded), nothing is flagged.
 */
export function scanKindEffects(file: string, text: string, policy?: KindPolicy, kind?: string): GuardFinding[] {
  if (!policy || policy.effectsAllowed) return [];
  const findings: GuardFinding[] = [];
  for (const pattern of EFFECT_PATTERNS) {
    const match = pattern.exec(text);
    if (!match) continue;
    findings.push({
      id: 'GATE-KIND-EFFECT',
      severity: 'high',
      file,
      line: lineOf(text, match.index),
      message: `WebGL or 3D effect (${match[0].trim()}) on a ${kind ?? 'non-tech'} site. The brief does not call for one.`,
      recommendation: 'Use photography or a static composition for this kind of site. Effects belong on tech and gaming sites.',
      unwaivable: true
    });
    break;
  }
  return findings;
}

/** Counts WebGL contexts across the whole project. Each context costs a GPU slot; browsers cap them. */
export function scanWebglCap(files: Array<{ file: string; text: string }>): GuardFinding[] {
  let total = 0;
  let firstFile = '';
  let firstLine = 1;
  for (const { file, text } of files) {
    for (const match of text.matchAll(WEBGL_CONTEXT)) {
      if (total === 0) {
        firstFile = file;
        firstLine = lineOf(text, match.index ?? 0);
      }
      total += 1;
    }
  }
  if (total <= WEBGL_CONTEXT_CAP) return [];
  return [{
    id: 'GATE-WEBGL-CAP',
    severity: 'high',
    file: firstFile,
    line: firstLine,
    message: `${total} WebGL contexts created; the cap is ${WEBGL_CONTEXT_CAP}. Browsers drop the oldest beyond that.`,
    recommendation: 'Share one renderer across scenes, or replace static ones with images.',
    unwaivable: true
  }];
}
