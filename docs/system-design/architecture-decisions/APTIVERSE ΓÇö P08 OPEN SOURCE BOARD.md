# APTIVERSE — P08 OPEN SOURCE BOARD

## Purpose
Unified contribution board: Aptiverse tasks + GitHub issues.

## Route
`/open-source`

## Resources
- Design image: `../designs/P08-screen.png`
- System design SVG: **Missing — to be provided by Aashutosh**

## Important architecture decisions

| Decision | Reason |
|---|---|
| Internal/external separation | Aptiverse tasks and external GitHub issues clearly distinguished. |
| Levels 1-5 | Contributor ladder by merged/reviewed work, not points. |
| Transactional claiming | 48h claim window, duplicate-claim prevention, one active claim for beginners (pilot). |
| GitHub authoritative for PRs | Never auto-create PRs/comments on third-party projects; never promise merge. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
