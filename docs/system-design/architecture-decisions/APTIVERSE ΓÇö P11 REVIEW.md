# APTIVERSE — P11 REVIEW

## Purpose
Reviewer workspace: files, diff, criteria, structured decision.

## Route
`/reviews/[revisionId]`

## Resources
- Design image: `../designs/P11-screen.png`
- System design SVG: **Missing — to be provided by Aashutosh**

## Important architecture decisions

| Decision | Reason |
|---|---|
| Criteria-gated acceptance | Accept locked until all criteria evaluated/passed. |
| Self-review prevention | Server-enforced; reviewer role required. |
| Separate review vs GitHub merge status | Aptiverse acceptance is its own record. |
| Evidence after acceptance only | Triggered by acceptance, exactly once. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
