---
name: sloppy
description: The AI slop UI & motion fixer. Eliminates purple gradients, sparkle icons, boxed cards, floating frames, unearned loops, fade-up-everything scroll reveals, slow hovers, marquees without pause, and low-evidence TypeScript via 3-tier severity gates (Floor/Reflex/Finish), wiring guards, multi-width checks, decoupled looks, and MCP tools.
metadata:
  version: 1.10.2
---

# Sloppy: Anti-Slop Engine

Eliminate AI UI and TypeScript slop with deterministic source scanning, 3-tier severity gates, surgical fixes, 100-point craft grading, 5 MIT UI libraries, and 21 permissive (`MIT`/`Apache-2.0`) motion ecosystems.

---

## The Ponytail Lazy UI Ladder

"The best UI is the UI you never had to render." Climb this ladder and stop at the lowest rung that solves the request:

1. **UI YAGNI**: Never add unrequested widgets, filter pills, search bars, extra tabs, or modals to fill space.
2. **Native First**: Use `<button type="button">`, `<dialog>`, `<select>`, `<input>`, CSS Grid/Flexbox, `:has()`, and `accent-color` before custom div soup or layout libs.
3. **Single Surface**: Step 1 clean elevated surface (`0 -> 1 -> 2`). Separate items with whitespace or `divide-y`, never nested bordered cards.
4. **Restrained Motion**: One contract (`150-200ms` hover, `200-300ms` panels, `300-500ms` sheets), `ease-out` entrances from `0.9-0.96` (`MOT-11`, `MOT-16`), `transform`/`opacity` only (`MOT-04`), no `transition: all` (`MOT-06`), no `scale(0)` (`MOT-11`), no static hover lift (`MOT-14`), no scroll-reveal saturation (`MOT-08`), no uniform fade-up (`MOT-15`), no permanent `will-change` (`MOT-17`), no off-contract durations (`MOT-18`). Always guard reduced motion (`MOT-03`, `MOT-12`, `MOT-13`), add pause controls to autoplay (`MOT-09`), never flash >3/sec (`MOT-10`), and avoid unearned loops (`MOT-01`, `MOT-02`).
5. **Copy Budget**: 3-7 words per headline. Zero hype or fake stats. Use `<Bar />` placeholders for secondary data.

---

## Progressive Specialist Skills (Load On-Demand Only)

Load only the specialist needed for your active domain to minimize context tokens:

| Specialist | Domain | Covered Rules |
| :--- | :--- | :--- |
| `sloppy-ui` | Surface elevation (0–3), single accent, Lucide replacement, liveliness | `VIS-01`..`03`, `VIS-06`..`08`, `MED-02`, `LIV-01` |
| `sloppy-copywriting` | 3–7 word budgets, concrete metrics, zero clichés | `CPY-01`, `CPY-02`, `CPY-04`..`07`, `TYP-08` |
| `sloppy-human` | Real product chrome, domain nouns, honest error/empty states | Chrome & microcopy authenticity |
| `sloppy-layoutmobile` | `>=66%` stage coverage, edge bleed, varied layouts, scroll safety | `STR-01`, `STR-02`, `UX-05` |
| `sloppy-code` | Accessible controls, valid handlers, stacking tokens, TS evidence | `AX-01`, `UX-02`, `TOK-01`, `COD-01`..`06` |

Deep topic guides (open only when needed): `references/craft.md`, `references/framing.md`, `references/motion.md`, `references/motion-review.md`, `references/kit.md`, `references/bento.md`, `references/looks.md`, `references/verify.md`.

---

## 3-Tier Severity Gates

1. **Floor (Hard CI Blockers)**: Contrast (`VIS-08`), dead handlers/links (`UX-02`), clickable `<div>` (`AX-01`), fabricated metrics (`CPY-01`), lorem ipsum (`CPY-07`), scroll lock (`UX-05`), `z-[9999]` (`TOK-01`), chained `!` (`COD-06`), missing reduced-motion (`MOT-03`), autoplay motion with no pause control (`MOT-09`), flashing/strobe animation (`MOT-10`). Never bypassed.
2. **Reflex (Overrulable AI Defaults)**: Purple gradients (`VIS-02`), gradient hero text (`VIS-01`), emerald monoculture (`VIS-03`), sparkles (`MED-02`), boxed cards (`STR-01`), floating frames (`STR-02`), infinite/layout-thrash motion (`MOT-01`, `MOT-02`, `MOT-04`), `transition: all` (`MOT-06`), slow hovers (`MOT-07`), scroll-reveal saturation (`MOT-08`), `scale(0)` entrances (`MOT-11`), unguarded CSS loops (`MOT-12`), parallax/3D tilt (`MOT-13`), hover lift on static cards (`MOT-14`), uniform entrance motion (`MOT-15`), overshoot/elastic easing (`MOT-16`), chained casts / `any` returns (`COD-02`, `COD-03`, `COD-04`). Pass in CI only with written rationale in `sloppy.config.json` (`overrules`) or inline:
   `// sloppy-override: VIS-02 Client brand requirement`
3. **Finish (Advisory)**: Narration comments (`COD-01`), empty object spreads (`COD-05`), permanent `will-change` hints (`MOT-17`), durations outside the declared motion scale (`MOT-18`), sterile surfaces (`LIV-01`), minor rhythm polish. Never blocks CI.

---

## Token-Efficient Agent Workflow (MCP & CLI)

Use the 5 primary MCP tools with compact/summary flags to keep context lean:
- `sloppy_check({ path, strict: true, compact: true })` — Run before and after edits; `compact: true` skips prose rubric feedback.
- `sloppy_plan({ path, look })` — Dry-run repair plan and unified diff with high-craft styling.
- `sloppy_fix({ path, look: "stageshow", only: [1, "VIS-02"], write: true })` — Surgical rewrite protected by the `--kept` wiring guard (`href`, `onClick`, form controls, headings). Automatically applies Stageshow-grade visual styling, tight typography, crisp 1px borders, and micro-interactions.
- `sloppy_catalog({ query, type, detail: "summary", limit: 10 })` — Search 5 MIT component libs (`stageshow`, `shadcn`, `motion-primitives`, `magicui`, `kokonutui`), 21 permissive motion ecosystems (`type: "motion"`), 74 patterns, 10 archetypes, and decoupled materials (`looks`). Pass `detail: "full"` only for source snippets.
- `sloppy_rules({ topic, ruleId, tier, compact: true })` — Query guidelines, project stack (`topic: "stack"`), or single canonical rules (`ruleId: "MOT-03"`).

**Mandatory Active UI/UX Transformation (Stageshow Visual Craft Overhaul)**:
When removing AI slop from a project, never stop at reporting linter warnings or passive diagnoses. Actively refactor the component's CSS, styling, layout, and interaction states to Stageshow quality:
1. **Solid, Tight Typography (`VIS-01`)**: Replace clipped transparent gradient text (`bg-clip-text text-transparent bg-gradient-to-r...`) on headings with solid high-contrast bold typography and tight tracking (`text-neutral-100 font-semibold tracking-tight` or light `text-neutral-900 font-semibold tracking-tight`).
2. **Stepped Surface Elevation (`STR-03`)**: Replace repetitive flat panels with disciplined 3-tier surface hierarchy: Canvas Step 0 (`bg-neutral-950`), Stage Step 1 (`bg-neutral-900/90 border border-neutral-800/80`), Elevated Card Step 2 (`bg-neutral-800/60 border border-neutral-700/60`).
3. **Crisp 1px Boundaries & No Glow Shadows (`VIS-07`)**: Eliminate colored ambient glows (`shadow-purple-500/50`) and blurry glassmorphism (`backdrop-blur-xl bg-white/10`). Replace with hairline 1px borders (`border border-neutral-800/80 shadow-sm`).
4. **Living Tactile Micro-Interactions (`LIV-01`)**: Eliminate sterile, dead buttons. Every interactive button, link, and control must provide immediate physical hover, active press (`active:scale-[0.98]`), and focus ring feedback (`transition-colors duration-150 hover:bg-neutral-800 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-400`).
5. **Snappy Explicit Transitions (`MOT-06`, `MOT-07`)**: Replace layout-thrashing `transition-all` with targeted property transitions (`transition-[color,background-color,border-color,opacity,transform] duration-150 ease-out`). Replace sluggish durations (`duration-500`) with snappy 150-200ms feedback.
6. **Asymmetric Bento Framing (`STR-01`, `STR-02`)**: Eliminate repetitive 3x3 uniform boxed cards. Restructure grids into asymmetric bento layouts with one clear hero card (`col-span-2`), secondary satellites, and edge bleeds (`>=66%` stage coverage).

Do not report completion until tangible, visible changes in UI styling, CSS, and layout have been verified in the code.

---

## Top Component & Pattern Architecture (Fix with the Best Libraries)

Never hand-roll brittle div soup or accept low-craft AI defaults. Sloppy bundles 5 permissive MIT component libraries, 74 production patterns, and 10 certified master archetypes. Use them directly to replace slop with world-class UI/UX:

### 1. The 5 Bundled Component Libraries

- **Stageshow (`packages/components/stageshow`)**:
  - *Best for*: Believable product shots, faux UI, app windows, phones, cursor walkthroughs, quiet list rows.
  - *Key Components*: `<Stage>`, `<Window>`, `<Phone>`, `<Row>`, `<Card>`, `<Bar>`, `<Text>`, `<Button>`, `<Badge>`, `<Chip>`, `<Toast>`.
  - *Motion primitives*: `<Roll>`, `<Count>`, `<Swap>`, `<Collapse>`, `<Fly>`, `<Popover>`, `<Expand>`.
- **shadcn / Radix (`packages/components/shadcn`)**:
  - *Best for*: Accessible, production-ready interactive controls with full keyboard navigation and focus-visible rings.
  - *Key Components*: `<Button>`, `<Dialog>`, `<DropdownMenu>`, `<Tabs>`, `<Tooltip>`, `<Accordion>`, `<Input>`, `<Select>`.
- **MagicUI (`packages/components/magicui`)**:
  - *Best for*: High-impact visual framing, bento grid layouts, animated borders, interactive marquees with pause controls.
  - *Key Components*: `<BentoGrid>`, `<BentoCard>`, `<BorderBeam>`, `<ShineBorder>`, `<Marquee>` (with pause on hover), `<Meteors>`.
- **Motion Primitives (`packages/components/motion-primitives`)**:
  - *Best for*: High-craft micro-interactions, spring physics, layout morphing, animated tabs, text reveals.
  - *Key Components*: `<Popover>`, `<TextEffect>`, `<AnimatedTabs>`, `<TransitionPanel>`, `<Dialog>`, `<Tilt>`.
- **KokonutUI (`packages/components/kokonutui`)**:
  - *Best for*: Contemporary AI input surfaces, matrix cards, ambient canvas meshes, modern SaaS card stacks.
  - *Key Components*: `<AiInput>`, `<ShapeHero>`, `<FlowField>`, `<MatrixCard>`, `<CardStack>`.

### 2. Component Replacement Matrix

When fixing slop, replace flawed elements with these proven patterns:

| Slop Anti-Pattern | AI Default | Recommended High-Craft Replacement | Library / Pattern |
| :--- | :--- | :--- | :--- |
| **Inaccessible Clickable Div / Sterile Button** (`AX-01`, `LIV-01`) | `<div onClick={...}>` or sterile flat `<button>` | `<Button variant="outline">` with active scale, focus ring, and tactile hover | `shadcn` / `stageshow` |
| **Boxed Card Monotony** (`STR-01`) | Repetitive 3x3 uniform bordered cards | `<BentoGrid>` with 1 dominant focal card (`col-span-2`) and secondary satellites | `magicui` / `patterns/bento` |
| **Unanchored Floating Frame** (`STR-02`) | Tiny centered floating card with air on 4 sides | `<Stage>` with `<Window>` filling `>=66%` width and bleeding secondary content off one edge | `stageshow` / `patterns/hero-demo` |
| **Cheesy AI Prompt Box** (`VIS-02`, `MED-02`) | Purple gradient container with Sparkles icon | `<AiInput>` with model selector, token budget, and clean semantic `<Zap>` icon | `kokonutui` / `patterns/ai-chat` |
| **Unearned Looping Animation** (`MOT-01`) | Bouncing or spinning icons (`animate-bounce`) | `<Roll>` or `<Count>` for cause-driven numeric state changes, or subtle `<TextEffect>` | `stageshow` / `motion-primitives` |
| **Janky Tab Switcher** | Unstyled tabs swapping abruptly | `<AnimatedTabs>` with sliding indicator and content cross-fade | `motion-primitives` / `shadcn` |

### 3. Proven Pattern Archetypes (`patterns/` & `packages/core/src/archetypes/`)

Borrow battle-tested layouts and tokens directly:
- **`dark-bento` / `ruled-bento`**: Dark stepped surfaces (`bg-neutral-950` ground, `bg-neutral-900` cards) with 1px border contrast and single signal accent.
- **`hero-demo` / `dark-hero`**: High-craft hero section with terminal or app satellite straddling the boundary.
- **`ai-agent-cockpit`**: 100/100 craft certified cockpit with multi-agent status, log waterfall, and keyboard-driven controls.
- **`developer-platform-hero`**: 100/100 craft certified developer hero with interactive code block, copy state, and zero gradient text.
- **`fintech-billing-suite`**: 100/100 craft certified data table with rolling totals, inline cell edits, and clear elevation.

```bash
# Fast agent CLI gates
sloppy check src/ --changed --strict --compact --json
sloppy audit src/ --code --strict --compact --json
sloppy fix src/Hero.tsx --stageshow --write
sloppy fix src/Hero.tsx --only 1,3 --write
sloppy verify http://127.0.0.1:1355 --a11y --multi-width
sloppy verify http://127.0.0.1:1355 --motion sloppy.motion.json
sloppy brief "<project brief>" --write && sloppy looks --deal
sloppy init --look <name>                       # writes palette, type, density, layout and motion contract
sloppy verify http://127.0.0.1:1355 --tells     # advisory rendered checks at desktop/tablet/phone
sloppy review http://127.0.0.1:1355            # screenshots + self-contained fresh-context review prompt
sloppy eval benchmarks/results.json             # blind preference + per-rule labeled metrics
sloppy hook install && sloppy gate
sloppy libs && sloppy list motion
```

Rendered visual tells are craft signals. They do not fail `verify`; browser or target
unavailability still exits with an error. Use `sloppy review` to capture the screenshots
and hand `review.md` to a reviewer with no source-code context. Evaluation claims require
the labeled protocol in `benchmarks/EVALUATION.md`; regression fixtures alone are not proof.

---

## Core Craft Summary (7 Rules)

1. **Ground & Elevate**: Step surfaces `0 -> 1 -> 2 -> 3` (`bg-neutral-950` -> `neutral-900` -> `neutral-800`); avoid identical bordered cards.
2. **Budget Copy**: Keep 3-7 real strings per hero/illustration (`<Bar />` for filler); no lorem ipsum or invented round-number metrics.
3. **Frame & Bleed**: Fill `>= 66%` of stage width and bleed filler off one edge; verify across 8 widths (375px-1920px).
4. **Purposeful Motion**: Guard reduced motion (`MOT-03`, `MOT-12`, `MOT-13`), animate `transform`/`opacity` (`MOT-04`), clean up WebGL/Lottie/Lenis (`MOT-05`), and keep feedback <300ms (`MOT-07`).
5. **Authentic Chrome & Icons**: Use semantic icons (`Activity`, `Zap`, `Terminal`, `Database`), never decorative sparkles or raw emojis (`MED-01`).
6. **TypeScript Honesty**: Zero `as unknown as T`, unvalidated `any`/`unknown` returns, `Record<string, any>`, or `foo!.bar`. Strict ignores require rationale (`// sloppy-ignore-next-line RULE -- reason`).
7. **Target Grade A+ (>=95/100)**: Run `sloppy rubric <file>` and `sloppy check --strict` before completion. Keep code and docs emoji-free and use Conventional Commits.
