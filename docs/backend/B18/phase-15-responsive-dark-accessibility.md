# B18 Phase 15 — Responsive, Dark/Light, Accessibility (WCAG 2.2 AA target)

**No WCAG conformance is claimed.** This is an automated + manual audit
with fixes; conformance needs assistive-technology testing with users.

## Automated QA actually run (production build, Chromium, API offline)
172 page loads: 43 routes (41 screens + `/` + 404) × {360, 768, 1280}px
light + 43 × 1280px dark. Sample-param routes rendered guest/error/empty
states because no API/DB was running — layout findings hold, content
findings for those routes are provisional.
- **Horizontal overflow: 0 / 172** at every viewport/theme.
- Page errors: 0. Images without `alt`: 0.
- Buttons without accessible name: 13 on `/workspace` → **0 after fix**.
- Nested `<main>` landmarks: 9 routes → **0 after fix** (feature mains
  inside AppShell became `<div>`, classes unchanged).
- Dark: stored-choice dark verified on app + landing after fix (below);
  body bg light `rgb(250,250,252)` / dark `rgb(16,18,26)`.
- Small targets (<24px, WCAG 2.5.8 AA minimum): ~472 instances across the
  matrix (icon buttons/chips, worst `/library`, `/evidence`, `/learn`).
  **Open** — needs a design-token spacing pass, not per-button hacks.
- Inputs without label/aria/placeholder: 7 of 12 on
  `/studio/topics/[id]` (block-editor fields). **Open.**
- Missing `<h1>` in guest state: settings, admin, hire, inbox + several
  sample-param routes; double `<h1>`: `/workspace`, `/studio/topics/[id]`.
  **Open** (heading-order pass per feature).

## Fixed in part 3
- Skip link ("Skip to main content", first Tab stop, verified) +
  `id="main-content"` on AppShell, landing, help, public portfolio,
  error/loading/404 mains.
- Global `:focus-visible` ring (2px `--primary`) so `outline-none`
  components (106 sites) still show keyboard focus.
- `prefers-reduced-motion` honoured globally.
- Theme init script in root layout: stored/system theme applied before
  first paint on **all** routes (public pages previously ignored the
  choice and always rendered light; app had light-flash risk). Tokens
  and colours unchanged.
- Dialog semantics (`role=dialog aria-modal aria-label`) on the 2 overlays
  lacking them (MobileNav "More", ResourcePreviewDrawer). Escape-to-close
  already existed in AppShell; focus trapping inside custom drawers is
  **not** implemented — open item (Radix Dialog is available).
- Workspace toolbar icon buttons now have accessible names (see phase 16).

## Contrast (computed from tokens, tokens preserved per instructions)
Light: ink 16.8:1, muted 4.58:1, primary 4.4:1 on canvas (4.59 surface),
white on primary-filled 5.45:1 — pass AA normal text except primary on
canvas is marginal. **Fail AA normal text in light:** success 2.93,
warning 2.06, error 3.61, accent-purple 3.77, accent-cyan 2.28 — these
have `-strong` variants for text (already used in banners/badges), but
`text-success` (156 sites), `text-warning` (83), `text-error` (182) are
used as text widely. Dark theme passes for all measured pairs
(muted 6.63, primary 5.89, error 4.97). Fix = migrate status text to
`-strong` tokens (visual change, needs founder/design sign-off) — open.
Border token is 1.21:1 (decorative dividers; not relied on as the sole
control boundary everywhere — audit interactive boundaries in the pass).

## Manual checks done
Keyboard: skip link first stop; Ctrl-K/Escape in shell (existing).
Touch: mobile nav targets ≥44px tall (existing); chip/icon targets are
the open item above. Drag: only hiring pipeline uses drag — keyboard
alternative not verified, open. Zoom/reflow: 360px matrix is the proxy;
200% zoom not separately tested.
