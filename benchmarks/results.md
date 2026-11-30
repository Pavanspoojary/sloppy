# Rule regression results

Generated from `benchmarks/manifest.json` (updated 2026-11-24).

5 fixtures. This is a regression report, not an effectiveness benchmark.
Only expected-positive cases are labeled. Other detections are unlabelled, not
false positives. This report cannot measure precision.

| Rule | Expected positives | Caught | Missed | Unlabelled detections |
| :--- | ---: | ---: | ---: | ---: |
| `BOXED_CARD_SYNDROME` | 2 | 2 | 0 | 0 |
| `CENTER_ALIGNED_EVERYTHING` | 0 | 0 | 0 | 1 |
| `CSS_LOOP_NO_REDUCED_GUARD` | 0 | 0 | 0 | 2 |
| `EMERALD_MONOCULTURE` | 1 | 1 | 0 | 1 |
| `FLAT_SURFACE_MONOTONY` | 0 | 0 | 0 | 2 |
| `GLOW_SHADOW` | 0 | 0 | 0 | 1 |
| `LOW_CONTRAST_GRAY` | 0 | 0 | 0 | 2 |
| `MADE_UP_AI_BADGE` | 1 | 1 | 0 | 1 |
| `PURPLE_GRADIENT_SLOP` | 1 | 1 | 0 | 1 |
| `SPARKLE_ICON_OVERLOAD` | 2 | 2 | 0 | 0 |
| `UNANCHORED_FLOATING_WINDOW` | 0 | 0 | 0 | 1 |
| `UNEARNED_ANIMATION` | 1 | 1 | 0 | 1 |
| `WORD_BUDGET_EXCEEDED` | 0 | 0 | 0 | 1 |

Reproduce with `npm run bench:rules`.
