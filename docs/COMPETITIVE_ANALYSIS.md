# Anti-slop projects: mechanisms and Sloppy’s next steps

Reviewed 2026-11-30. This compares public project documentation with this checkout. Repository popularity is not a quality measure. Most projects do not publish a controlled evaluation, so no effectiveness ranking or benchmark claims are made here.

## Projects worth learning from

| Project | What it does well | What Sloppy can reuse |
|---|---|---|
| [Taste Skill](https://github.com/Leonxlnx/taste-skill) | Starts with page purpose, provides real assets and page-specific direction, then checks the served result at desktop, tablet, and phone widths. Its finish gate retries only a bounded number of times. | Treat art direction, asset choice, and rendered checks as one workflow. Keep the retry limit. |
| [Hallmark](https://github.com/nutlope/hallmark) | Pairs a positive theme selection with a catalog of recognizable tells and browser-backed checks. | Give agents a concrete direction to build toward, alongside the anti-pattern checks. |
| [Sloplint](https://github.com/callmehai/sloplint) | Measures computed styles in Chromium and shows before/after screenshots with changed regions. | Make findings inspectable in the browser and show what changed, not just a source line. |
| [Antiwebslop](https://github.com/cesaroeduardo/antiwebslop) | Keeps the tool small and documents a blind A/B protocol. Its README explicitly says measured runs are still pending. | Copy the protocol and restraint; do not present the protocol itself as proof. |
| [Impeccable](https://github.com/pbakaus/impeccable) | Offers narrow actions for shaping, critique, accessibility, and polish, with project context files. | Make the next action specific to one page or component and preserve project identity. |
| [Unslop](https://github.com/SalvatoreCampagnese/unslop-skill) | Measures browser output and treats most aesthetic tells as heuristics. It explicitly avoids an AI-authorship score. | Separate measurable defects from craft suggestions; do not label a design as AI-made. |

## Shared mechanics

1. **Choose direction before styling.** A page needs a job, audience, reference or declared visual direction. A deny-list alone swaps one default for another.
2. **Inspect the rendered page.** Computed styles and geometry reveal framework output that source scanning cannot. Check more than one viewport.
3. **Close the loop.** Audit, make a focused change, render again, and stop after a small fixed number of repair rounds.
4. **Keep evidence visible.** Findings should name the rule, location or screenshot region, viewport, and confidence. Overrides should carry a reason.
5. **Measure the tool.** Blind preference and labeled detector examples answer different questions. Do not compress them into an uncalibrated quality score.
6. **Respect the project.** Brand constraints and real product content can justify choices that resemble common patterns.

## Sloppy’s current position

Already present in this checkout:

- Source rules with severity, confidence, evidence type, false-positive notes, and rationale-based overrides.
- Browser checks for responsive layout, accessibility, and declared motion interactions.
- A first rendered tell pass at 1440, 768, and 390 pixels. These visual findings are advisory and do not make `verify` fail.
- Material definitions with palette, type scale, radius, density, layout motif, component identity, and motion contract. `sloppy init --look <name>` writes a `DESIGN.md` contract.
- Look-deal history and convergence warnings. A warning asks for a deliberate choice; it is not a ban.
- A guarded finish gate and checks for assets, declared product kind, and project constraints.
- A fresh-review pack: `sloppy review <url>` captures three viewport screenshots and writes a self-contained prompt with the saved brief, design contract, and advisory findings.
- An evaluation command: `sloppy eval <results.json>` reports blinded preference counts and per-rule precision/recall from labeled cases.

These capabilities are present in the local branch. Type checks, the build, and unit suite pass; a human evaluation run is still needed before effectiveness claims.

## Remaining gaps

1. **No measured effectiveness yet.** `benchmarks/` still has regression fixtures, not a stratified, human-labeled dataset. The new protocol and summarizer do not establish that Sloppy improves pages. Run the protocol in `benchmarks/EVALUATION.md` before publishing results.
2. **No automatic before/after repair proof.** `sloppy review` captures a page for human review, but `sloppy fix` does not yet re-render the page, compare screenshots, or roll back a visual regression.
3. **No human-calibrated tell thresholds.** Uniform radius, gradients, blur, and card rows can be intentional. Keep them advisory until labeled examples show acceptable false-positive rates.
4. **No project-output convergence history.** Look deals avoid recently dealt materials, and known fingerprints warn about familiar clusters. Sloppy does not yet compare successive rendered builds from the same project.
5. **The reviewer still needs a human or separate agent.** The review pack is a handoff, not an automatic visual verdict.
6. **Fixture provenance is mixed.** Keep upstream-derived fixtures out of published datasets until source and redistribution rights are recorded.

## Order of work

1. Finish and release the current rendered-tell, material, brief, asset, and gate changes with their focused tests.
2. Use `sloppy review` on representative real pages. Collect reviewer feedback before adding more heuristic rules.
3. Build a labeled evaluation set across page types and both clean and flawed cases. Keep blind human preference separate from detector metrics.
4. Add before/after screenshot capture to repair only after the evaluation fixtures can detect regressions.
5. Revisit thresholds from observed false positives. Do not increase the rule count just to match a competitor’s catalog size.

## Do not copy

- Large rule counts without per-rule evidence and false-positive control.
- Global bans on cards, gradients, color, shadows, or centered layouts.
- A numerical “AI probability” or a composite craft grade presented as empirical proof.
- More agent hooks or configuration than a project can understand and safely disable.
