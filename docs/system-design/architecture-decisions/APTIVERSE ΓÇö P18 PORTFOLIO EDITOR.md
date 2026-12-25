# APTIVERSE — P18 PORTFOLIO EDITOR

## Purpose
Evidence-backed portfolio editor: sections, live preview, draft/publish.

## Route
`/portfolio`

## Resources
- Design image: `../designs/P18-screen.png`
- System design SVG: `../svg/P18-p18.svg`

## Important architecture decisions

| Decision | Reason |
|---|---|
| Three-pane editor | Sections + editor + live preview with device switcher. |
| Draft vs published versions | Autosave draft; transactional publish; unpublish keeps draft. |
| Reference P12 evidence | Evidence integrity preserved; self-reported labelled. |
| Section-level visibility | Privacy control per section. |
| Shared P18/P19 renderer | Preview matches published portfolio. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
