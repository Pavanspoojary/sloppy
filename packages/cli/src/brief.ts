/**
 * `sloppy brief`: classify a project brief into a site kind before any design work.
 * The kind decides which effects are allowed and whether photography leads the hero.
 * With --write the result is saved to .sloppy/brief.json, where the finish gate reads it.
 */

import fs from 'node:fs';
import path from 'node:path';
import { classifyBrief, type KindClassification } from '@sloppy-ai/core';

export const BRIEF_FILE = '.sloppy/brief.json';

export interface BriefRecord extends KindClassification {
  brief: string;
  classifiedAt: string;
}

export function runBrief(text: string, options: { write: boolean; cwd?: string; now?: string }): BriefRecord {
  const classification = classifyBrief(text);
  const record: BriefRecord = {
    ...classification,
    brief: text,
    classifiedAt: options.now ?? new Date().toISOString()
  };
  if (options.write) {
    const file = path.join(options.cwd ?? process.cwd(), BRIEF_FILE);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`);
  }
  return record;
}

export function describeBrief(record: BriefRecord): string[] {
  const { policy } = record;
  return [
    `Kind:        ${record.kind} (${record.confidence} confidence)`,
    `Matched:     ${record.matched.length ? record.matched.join(', ') : 'no keywords; defaulted to software'}`,
    `Effects:     ${policy.effectsAllowed ? 'WebGL, shaders and 3D allowed' : 'no WebGL, shaders or 3D scenes'}`,
    `Hero:        ${policy.photoFirst ? 'real photography leads' : 'product UI or type leads'}`,
    `Theme:       ${policy.themeBias === 'either' ? 'light or dark' : policy.themeBias}`
  ];
}
