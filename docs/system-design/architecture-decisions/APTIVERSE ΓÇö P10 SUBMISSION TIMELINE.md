# APTIVERSE — P10 SUBMISSION TIMELINE

## Purpose
Contributor timeline: immutable revisions, feedback, resubmission.

## Route
`/submissions/[submissionId]`

## Resources
- Design image: `../designs/P10-screen.png`
- System design SVG: **Missing — to be provided by Aashutosh**

## Important architecture decisions

| Decision | Reason |
|---|---|
| Immutable revisions | Append-only events; revision-specific reviews. |
| Separate contributor/reviewer states | Clear who acts next. |
| Idempotent submissions | Duplicate submit cannot create duplicate records. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
