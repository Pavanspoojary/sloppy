# Rule benchmark results

Generated from `benchmarks/manifest.json` (updated 2026-11-24).

5 labelled fixtures. This is a regression harness, not a calibrated
quality benchmark: precision and recall below cover only these fixtures, and a
rule with no negative case cannot show a false-positive rate.

| Rule | Precision | Recall | TP | FP | TN | FN |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `BOXED_CARD_SYNDROME` | 1 | 1 | 2 | 0 | 0 | 0 |
| `CENTER_ALIGNED_EVERYTHING` | 0 | n/a | 0 | 1 | 0 | 0 |
| `CSS_LOOP_NO_REDUCED_GUARD` | 0 | n/a | 0 | 2 | 0 | 0 |
| `EMERALD_MONOCULTURE` | 0.5 | 1 | 1 | 1 | 0 | 0 |
| `FLAT_SURFACE_MONOTONY` | 0 | n/a | 0 | 2 | 0 | 0 |
| `GLOW_SHADOW` | 0 | n/a | 0 | 1 | 0 | 0 |
| `LOW_CONTRAST_GRAY` | 0 | n/a | 0 | 2 | 0 | 0 |
| `MADE_UP_AI_BADGE` | 0.5 | 1 | 1 | 1 | 0 | 0 |
| `PURPLE_GRADIENT_SLOP` | 0.5 | 1 | 1 | 1 | 0 | 0 |
| `SPARKLE_ICON_OVERLOAD` | 1 | 1 | 2 | 0 | 0 | 0 |
| `UNANCHORED_FLOATING_WINDOW` | 0 | n/a | 0 | 1 | 0 | 0 |
| `UNEARNED_ANIMATION` | 0.5 | 1 | 1 | 1 | 0 | 0 |
| `WORD_BUDGET_EXCEEDED` | 0 | n/a | 0 | 1 | 0 | 0 |

Reproduce with `npm run bench:rules`.
