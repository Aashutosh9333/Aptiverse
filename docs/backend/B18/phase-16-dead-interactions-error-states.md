# B18 Phase 16 — Dead Interactions, Error Boundaries, Offline/Retry

## Audit method + counts (static, whole web tree)
1,267 buttons, 1,872 onClick handlers, 0 `href="#"`, 0 no-op
`onClick={() => {}}`, 0 `<a onClick>` without href. **115 buttons have no
onClick, no submit type and no disabled state** (some may rely on parent
handlers/forms — upper bound). Worst clusters: open-source submission
sidebar/timeline (15), workspace notes (16), task sidebar (5), fake
paginations (11). Simulations are labelled in UI copy (AI tutor/coach,
voice, demo accounts) — verified, B17 honesty intact.

## Fixed in part 3
- **Fake pagination removed** (library/learning/open-source): decorative
  page buttons with fabricated totals (128/48/24) replaced by honest
  result counts; all filtered results already render on one page.
- **Workspace notes dead cluster**: ActionToolbar (13 handler-less,
  nameless icon buttons) now labelled + disabled with reason (real
  formatting is in the Rich Text toolbar; AI Assist disabled, B17).
  PageHeader Favorite = real local toggle (`aria-pressed`), Share =
  copy-link, Export disabled+labelled. NotebookSidebar rows = real local
  selection; Import/Settings/Add-Tag disabled+labelled.
- **Studio Underline button ran Bold** — now `toggleUnderline()`.
- Root `error.tsx`/`loading.tsx`/`not-found.tsx` were one-word stubs.
  Now: error boundary with retry (`reset()`) + home, no error detail
  leaked; loading skeleton with `role=status` + `aria-busy`; 404 with
  home/search + noindex. Added `global-error.tsx`.
- **Global offline banner** (`online`/`offline` events, `role=status`)
  in Providers; inbox/studio already had their own connection states.
- Query retry bounded to 1 (phase 14) so retry/error states surface fast.

## Open (ranked)
1. Remaining ~90 handler-less buttons (open-source submission/task
   sidebars, evidence, dashboard header, hiring…) — each needs
   implement-or-disable per feature owner; list regenerable by the audit
   grep in testing-plan.md. Do not ship pilot claiming these work.
2. No per-route `error.tsx`/`loading.tsx` below root — segment failures
   bubble to root boundary (acceptable, loses shell context).
3. 26 native `alert/confirm/prompt` sites — replace with in-app dialogs
   (focus management + styling), destructive confirms first.
4. Toast-only feedback (105 sites) has no `aria-live` guarantee audited.
