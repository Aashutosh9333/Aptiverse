# APTIVERSE — P12 EVIDENCE

## Purpose
Review-backed evidence record with visibility controls.

## Route
`/evidence/[evidenceId]`

## Resources
- Design image: `../designs/P12-screen.png`
- System design SVG: **Missing — to be provided by Aashutosh**

## Important architecture decisions

| Decision | Reason |
|---|---|
| Automatic, idempotent issuance | Unique per submission; never manual/arbitrary skill scores. |
| Private by default | Private/Shared/Public + portfolio toggle; revocable share links. |
| Versioned snapshots | Commit/revision-specific; auditable revocation. |
| Public-safe projection | Only approved fields leave the private record. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
