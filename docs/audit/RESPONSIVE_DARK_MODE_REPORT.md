# APTIVERSE — Responsive Design & Dark Mode QA Report

Date: 24 December 2026. Real Chromium (Playwright) against production build.

## Result: 168/168 PASS

12 pages × 7 viewports (360×800, 390×844, 768×1024, 1024×768, 1280×800,
1440×900, 1920×1080) × light/dark. Every combination: HTTP 200, no
horizontal overflow (>2px), screenshot captured in
`docs/audit/screenshots/responsive/` (168 PNGs + results.json).
Dark body background verified `rgb(16,18,26)` = #10121A on all dark runs.

## Visual inspection

Manually inspected: P11 360 dark (readable, bottom nav, sticky action bar),
P05 390 dark (curriculum rail filled first screen — fixed, see below),
P02 360 light (previous run). Dark cards/inputs/badges use semantic tokens;
no light inputs or white flashes observed. Theme persists via
localStorage `aptiverse-theme` and applies across routes (AppShell +
landing navbar read it on mount).

## Issues found and fixed

1. P05 mobile: curriculum rail occupied the full first screen before the
   lesson. Fixed: collapsible curriculum (Show/Hide toggle, hidden by
   default below xl, always visible on desktop) —
   `features/learning/lesson/InteractiveLesson.tsx`.
2. Earlier in Prototype V1 completion: P06 mobile pane switcher,
   global overflow-x clip, min-width fixes, mobile bottom nav + More sheet.

## Remaining minor issues

- P11 sticky bottom action bar overlays content while scrolling (by
  design; content reachable by scrolling past).
- Full focus-trap audit and per-component contrast measurement not done;
  Escape dismissal + labelled controls verified in e2e.
- Monaco/Tiptap dark surfaces use code token; editor theme not switched
  dynamically.

## Build/test results (24 Dec 2026, after fix)

typecheck PASS · lint PASS · unit 4/4 PASS · build PASS · e2e 5/5 PASS
(workflows A–F preserved).

## All 168 combinations

| Page | Viewport | Theme | Status |
|---|---|---|---|
| P01 | 360x800 | light | PASS |
| P02 | 360x800 | light | PASS |
| P03 | 360x800 | light | PASS |
| P04 | 360x800 | light | PASS |
| P05 | 360x800 | light | PASS |
| P06 | 360x800 | light | PASS |
| P07 | 360x800 | light | PASS |
| P08 | 360x800 | light | PASS |
| P09 | 360x800 | light | PASS |
| P10 | 360x800 | light | PASS |
| P11 | 360x800 | light | PASS |
| P12 | 360x800 | light | PASS |
| P01 | 390x844 | light | PASS |
| P02 | 390x844 | light | PASS |
| P03 | 390x844 | light | PASS |
| P04 | 390x844 | light | PASS |
| P05 | 390x844 | light | PASS |
| P06 | 390x844 | light | PASS |
| P07 | 390x844 | light | PASS |
| P08 | 390x844 | light | PASS |
| P09 | 390x844 | light | PASS |
| P10 | 390x844 | light | PASS |
| P11 | 390x844 | light | PASS |
| P12 | 390x844 | light | PASS |
| P01 | 768x1024 | light | PASS |
| P02 | 768x1024 | light | PASS |
| P03 | 768x1024 | light | PASS |
| P04 | 768x1024 | light | PASS |
| P05 | 768x1024 | light | PASS |
| P06 | 768x1024 | light | PASS |
| P07 | 768x1024 | light | PASS |
| P08 | 768x1024 | light | PASS |
| P09 | 768x1024 | light | PASS |
| P10 | 768x1024 | light | PASS |
| P11 | 768x1024 | light | PASS |
| P12 | 768x1024 | light | PASS |
| P01 | 1024x768 | light | PASS |
| P02 | 1024x768 | light | PASS |
| P03 | 1024x768 | light | PASS |
| P04 | 1024x768 | light | PASS |
| P05 | 1024x768 | light | PASS |
| P06 | 1024x768 | light | PASS |
| P07 | 1024x768 | light | PASS |
| P08 | 1024x768 | light | PASS |
| P09 | 1024x768 | light | PASS |
| P10 | 1024x768 | light | PASS |
| P11 | 1024x768 | light | PASS |
| P12 | 1024x768 | light | PASS |
| P01 | 1280x800 | light | PASS |
| P02 | 1280x800 | light | PASS |
| P03 | 1280x800 | light | PASS |
| P04 | 1280x800 | light | PASS |
| P05 | 1280x800 | light | PASS |
| P06 | 1280x800 | light | PASS |
| P07 | 1280x800 | light | PASS |
| P08 | 1280x800 | light | PASS |
| P09 | 1280x800 | light | PASS |
| P10 | 1280x800 | light | PASS |
| P11 | 1280x800 | light | PASS |
| P12 | 1280x800 | light | PASS |
| P01 | 1440x900 | light | PASS |
| P02 | 1440x900 | light | PASS |
| P03 | 1440x900 | light | PASS |
| P04 | 1440x900 | light | PASS |
| P05 | 1440x900 | light | PASS |
| P06 | 1440x900 | light | PASS |
| P07 | 1440x900 | light | PASS |
| P08 | 1440x900 | light | PASS |
| P09 | 1440x900 | light | PASS |
| P10 | 1440x900 | light | PASS |
| P11 | 1440x900 | light | PASS |
| P12 | 1440x900 | light | PASS |
| P01 | 1920x1080 | light | PASS |
| P02 | 1920x1080 | light | PASS |
| P03 | 1920x1080 | light | PASS |
| P04 | 1920x1080 | light | PASS |
| P05 | 1920x1080 | light | PASS |
| P06 | 1920x1080 | light | PASS |
| P07 | 1920x1080 | light | PASS |
| P08 | 1920x1080 | light | PASS |
| P09 | 1920x1080 | light | PASS |
| P10 | 1920x1080 | light | PASS |
| P11 | 1920x1080 | light | PASS |
| P12 | 1920x1080 | light | PASS |
| P01 | 360x800 | dark | PASS |
| P02 | 360x800 | dark | PASS |
| P03 | 360x800 | dark | PASS |
| P04 | 360x800 | dark | PASS |
| P05 | 360x800 | dark | PASS |
| P06 | 360x800 | dark | PASS |
| P07 | 360x800 | dark | PASS |
| P08 | 360x800 | dark | PASS |
| P09 | 360x800 | dark | PASS |
| P10 | 360x800 | dark | PASS |
| P11 | 360x800 | dark | PASS |
| P12 | 360x800 | dark | PASS |
| P01 | 390x844 | dark | PASS |
| P02 | 390x844 | dark | PASS |
| P03 | 390x844 | dark | PASS |
| P04 | 390x844 | dark | PASS |
| P05 | 390x844 | dark | PASS |
| P06 | 390x844 | dark | PASS |
| P07 | 390x844 | dark | PASS |
| P08 | 390x844 | dark | PASS |
| P09 | 390x844 | dark | PASS |
| P10 | 390x844 | dark | PASS |
| P11 | 390x844 | dark | PASS |
| P12 | 390x844 | dark | PASS |
| P01 | 768x1024 | dark | PASS |
| P02 | 768x1024 | dark | PASS |
| P03 | 768x1024 | dark | PASS |
| P04 | 768x1024 | dark | PASS |
| P05 | 768x1024 | dark | PASS |
| P06 | 768x1024 | dark | PASS |
| P07 | 768x1024 | dark | PASS |
| P08 | 768x1024 | dark | PASS |
| P09 | 768x1024 | dark | PASS |
| P10 | 768x1024 | dark | PASS |
| P11 | 768x1024 | dark | PASS |
| P12 | 768x1024 | dark | PASS |
| P01 | 1024x768 | dark | PASS |
| P02 | 1024x768 | dark | PASS |
| P03 | 1024x768 | dark | PASS |
| P04 | 1024x768 | dark | PASS |
| P05 | 1024x768 | dark | PASS |
| P06 | 1024x768 | dark | PASS |
| P07 | 1024x768 | dark | PASS |
| P08 | 1024x768 | dark | PASS |
| P09 | 1024x768 | dark | PASS |
| P10 | 1024x768 | dark | PASS |
| P11 | 1024x768 | dark | PASS |
| P12 | 1024x768 | dark | PASS |
| P01 | 1280x800 | dark | PASS |
| P02 | 1280x800 | dark | PASS |
| P03 | 1280x800 | dark | PASS |
| P04 | 1280x800 | dark | PASS |
| P05 | 1280x800 | dark | PASS |
| P06 | 1280x800 | dark | PASS |
| P07 | 1280x800 | dark | PASS |
| P08 | 1280x800 | dark | PASS |
| P09 | 1280x800 | dark | PASS |
| P10 | 1280x800 | dark | PASS |
| P11 | 1280x800 | dark | PASS |
| P12 | 1280x800 | dark | PASS |
| P01 | 1440x900 | dark | PASS |
| P02 | 1440x900 | dark | PASS |
| P03 | 1440x900 | dark | PASS |
| P04 | 1440x900 | dark | PASS |
| P05 | 1440x900 | dark | PASS |
| P06 | 1440x900 | dark | PASS |
| P07 | 1440x900 | dark | PASS |
| P08 | 1440x900 | dark | PASS |
| P09 | 1440x900 | dark | PASS |
| P10 | 1440x900 | dark | PASS |
| P11 | 1440x900 | dark | PASS |
| P12 | 1440x900 | dark | PASS |
| P01 | 1920x1080 | dark | PASS |
| P02 | 1920x1080 | dark | PASS |
| P03 | 1920x1080 | dark | PASS |
| P04 | 1920x1080 | dark | PASS |
| P05 | 1920x1080 | dark | PASS |
| P06 | 1920x1080 | dark | PASS |
| P07 | 1920x1080 | dark | PASS |
| P08 | 1920x1080 | dark | PASS |
| P09 | 1920x1080 | dark | PASS |
| P10 | 1920x1080 | dark | PASS |
| P11 | 1920x1080 | dark | PASS |
| P12 | 1920x1080 | dark | PASS |
