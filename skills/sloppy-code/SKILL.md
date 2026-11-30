---
name: sloppy-code
description: Specialist anti-slop skill for React/TypeScript component architecture, accessibility semantics, dead placeholder cleanup, and code comment hygiene. Load on-demand when writing component code, refactoring logic, or auditing comments.
metadata:
  version: 1.4.2
---

# Sloppy Code: Component Semantics, Accessibility & Comment Hygiene

This specialist skill enforces professional senior-developer standards across React, TypeScript, and JSX implementations. It strips synthetic AI noise and guarantees accessible interactive controls.

---

## 1. Comment Hygiene Pass (`COD-01`)

AI code generators litter files with low-signal narration comments and decorative box-drawing banners.

### Narration Comments Blocked & Stripped:
- Comments stating the obvious next line:
  - `// Render the header button`
  - `// Return the component JSX`
  - `// Main container wrapper`
  - `// State management variables`
  - `// Handle click event`
- Decorative ascii box-drawing section banners:
  - `/* ========================================================================== */`
  - `// ---------------------------------------------------------------------------`
  - `///////////////////////////////////////////////////////////////////////////////`

### Comments Strictly Preserved:
- **Invariants**: `// Invariant: User token must be validated before render`
- **Workaround Rationales**: `// Workaround: Safari 15 flex child requires explicit min-height`
- **Performance Rationale**: `// Note: Debounce threshold must remain >= 300ms to avoid rate-limiting`
- **Pragmas**: `// eslint-disable...`, `// @ts-expect-error...`, `// sloppy-override: ...`

---

## 2. Accessible Controls & Semantics (`AX-01` - Floor Blocker)

AI agents routinely render `<div onClick={handleClick}>` without accessibility affordances.

### Required Accessibility Semantics & Top Components:
1. **Use Shadcn / Stageshow Button Primitives (`packages/components/shadcn` or `packages/components/stageshow`)**:
   ```tsx
   import { Button } from '@/components/ui/button';
   // Native button with keyboard focus-visible ring, disabled state, and micro-interaction
   <Button variant="outline" size="sm" onClick={handleClick}>
     Deploy Service
   </Button>
   ```
2. **Native `<button>` Fallback**: Always prefer native `<button type="button">` over raw clickable `<div>`.
3. If a custom container must be interactive:
   - Provide `role="button"`
   - Provide `tabIndex={0}` for keyboard navigation
   - Provide an `onKeyDown` handler that triggers on Enter and Space:
     ```tsx
     <div
       role="button"
       tabIndex={0}
       onClick={handleClick}
       onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleClick(); }}
       className="cursor-pointer focus:outline-none focus:ring-2 focus:ring-neutral-400"
     >
       Action
     </div>
     ```

---

## 3. Zero Dead Placeholder Callbacks (`UX-02` - Floor Blocker)

- **Dead Anchor Targets**: Never use `href="#"` or `href="javascript:void(0)"`. Link to authentic routes (`href="/dashboard"`, `href="/api/docs"`) or use a semantic `<button>`.
- **Empty Handlers**: Replace empty stubs like `onClick={() => {}}` with functional dispatch, state mutation, or an explicit logged callback (`onClick={() => console.log('Action triggered')}`).

---

## 4. Stacking Context Discipline (`TOK-01` - Floor Blocker)

- Arbitrary z-index escalation (`z-[9999]`, `z-[99999]`, `style={{ zIndex: 10000 }}`) is blocked.
- Use structured, predictable stacking scale:
  - `z-0`: Base canvas ground
  - `z-10`: Sticky headers and navbars
  - `z-20`: Dropdowns, popovers, tooltips
  - `z-50`: Modals, dialog overlays, command bars

---

## 5. Low-Evidence TypeScript Code Rules (`COD-02`..`COD-06`)

AI agents often fabricate type safety that compiles without runtime guarantees:
- **`COD-02` (`CHAINED_TYPE_ASSERTION`, Reflex)**: Avoid `as unknown as T` or `as any as T`; validate shapes with type guards or Zod schemas.
- **`COD-03` (`UNVALIDATED_DYNAMIC_RETURN`, Reflex)**: Specify concrete return interfaces instead of `(): any` or `(): Promise<unknown>`.
- **`COD-04` (`BROAD_RECORD_SLOP`, Reflex)**: Replace broad `Record<string, any>` / `Record<string, unknown>` maps with explicit property keys or union dictionaries.
- **`COD-05` (`EMPTY_OBJECT_SPREAD`, Finish)**: Avoid `...(cond ? { key } : {})`; declare optional properties explicitly.
- **`COD-06` (`NON_NULL_ASSERTION_SLOP`, Floor)**: Never chain `foo!.bar!.baz`; use optional chaining (`?.`) or defensive guards.
- **Strict Invariant Ignores (`--strict`)**: Suppressing any rule with `// sloppy-ignore-next-line <RULE>` in strict mode requires a written invariant reason (`-- <reason>` of at least 5 characters), e.g. `// sloppy-ignore-next-line COD-02 -- Checked invariant: validated via Zod upstream`.

---

## 6. Ponytail Native Platform Primitives (Zero Over-Engineering)

- **Native HTML Elements Over Hand-Rolled Divs**:
  - Always reach for `<button type="button">` over `<div onClick=... role="button">`.
  - Always reach for native `<dialog>` or native form controls (`<input type="date">`, `<select>`, `<input type="checkbox">`) before hand-rolling 300 lines of custom dropdown or modal state.
- **CSS Transitions Over Heavy Runtime Engines**:
  - Use explicit CSS transitions (`transition-[color,background-color,border-color,opacity,transform] duration-150 ease-out`) for hover, focus, and state reveals. Never use `transition-all` (`MOT-06`).
  - Never import external physics libraries when 2 lines of CSS transitions accomplish the same user orientation.
- **Minimal State Complexity**:
  - Compute values in-render where possible; avoid redundant `useState` + `useEffect` chains that lead to synchronization bugs and layout thrashing.
