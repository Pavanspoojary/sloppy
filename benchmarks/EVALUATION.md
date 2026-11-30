# Sloppy evaluation protocol

The existing fixtures are regression tests, not a quality benchmark. Do not publish precision, recall, or preference claims until a labeled run exists.

## Blind UI comparison

1. Use the same brief, model, model settings, project scaffold, and time budget for baseline and Sloppy runs. Record versions and any skipped run.
2. Collect at least 30 briefs across product UI, dashboards, commerce, editorial, and services. Include both new builds and redesigns. Preserve the original prompt and page type.
3. Randomize which screenshot is A or B for each pair. Reviewers see screenshots and the brief, but not the condition, author, or rule report. Ask which page better serves the brief, or whether they tie. Score task clarity and visual fit separately; do not collapse them into a single grade.
4. Capture the same desktop, tablet, and phone widths for both conditions. Exclude a pair only for a recorded technical failure, and report the exclusion count.
5. Keep the reviewer picks in `pairs` and reveal the A/B condition mapping only after picks are locked. Reviewers should not be Sloppy authors for the first pass.

## Detector labels

For every rule under evaluation, label positive and negative examples independently of the detector output. Put each labeled case in `rules[].cases` with boolean `expected` and `actual` values. Report precision and recall per rule. A null value means the supplied cases cannot define that metric. Do not infer labels from the detector's own message or use only positive examples.

The current `benchmarks/manifest.json` is not that label set: its `expected` arrays are positive regression examples only. `npm run bench:rules` reports expected hits, misses, and unlabelled detections; it does not calculate precision or false-positive rates. Use `sloppy eval` only with independently labeled cases.

## Results file

Copy `results.example.json`, add the blinded picks and complete A/B mapping after review, then run:

```bash
sloppy eval benchmarks/results.json
```

The command reports Sloppy preference among non-ties and per-rule confusion counts. It intentionally emits no composite quality score. The example file is illustrative and must not be cited as measured evidence.

Publish the brief set, conditions, model/version, reviewer count, exclusions, raw aggregate counts, and date with any result. Keep visual heuristics advisory until labeled cases show useful precision and false-positive rates.
