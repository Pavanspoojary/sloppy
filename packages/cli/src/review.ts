export interface FreshReviewInput {
  target: string;
  brief: string | null;
  designContract: string | null;
  screenshots: string[];
  findings: Array<{ rule: string; message: string; evidence?: { selector?: string; viewport?: { width: number; height: number } } }>;
}

/** Self-contained prompt for a reviewer with no source or agent-session context. */
export function createFreshReviewPrompt(input: FreshReviewInput): string {
  const shots = input.screenshots.length ? input.screenshots.map((file) => `- ${file}`).join('\n') : '- No screenshots captured.';
  const findings = input.findings.length
    ? input.findings.map((finding) => `- ${finding.rule}${finding.evidence?.selector ? ` at ${finding.evidence.selector}` : ''}${finding.evidence?.viewport ? ` (${finding.evidence.viewport.width}x${finding.evidence.viewport.height})` : ''}: ${finding.message}`).join('\n')
    : '- No automated visual tells reported.';
  return `# Independent UI review\n\nReview the screenshots as if you have no access to the source code or the builder conversation. Judge the page against its stated purpose. Do not infer AI authorship from a visual convention.\n\n## Target\n\n${input.target}\n\n## Project brief\n\n${input.brief?.trim() || 'No brief was saved. Treat this as unknown, not as permission to invent a purpose.'}\n\n## Design contract\n\n${input.designContract?.trim() || 'No DESIGN.md was found.'}\n\n## Screenshots\n\n${shots}\n\n## Automated advisory findings\n\nThese are advisory prompts, not verdicts. Confirm each in the screenshot before accepting it.\n\n${findings}\n\n## Review task\n\n1. State what the page is for and whether its hierarchy makes that clear within five seconds.\n2. Check that the visual choices fit the brief and declared contract; call out generic defaults only when they weaken this product.\n3. Check each viewport for clipping, crowded controls, unreadable text, and lost content.\n4. Return at most three prioritized findings. For each, name the screenshot and visible region, explain the user impact, and give one concrete fix.\n5. If no material issue exists, say so. Do not invent defects to fill the list.\n`;
}
