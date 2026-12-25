# APTIVERSE — P17 REVIEW QUEUE

## Purpose
Centralized reviewer queue: claim, workload, expertise match, history.

## Route
`/reviews`

## Resources
- Design image: `../designs/P17-screen.png`
- System design SVG: `../svg/P17-p17.svg`

## Important architecture decisions

| Decision | Reason |
|---|---|
| Table-based queue | Efficient operational management across modules. |
| Atomic claiming + workload limits | No duplicate assignment; capacity protects quality. |
| Expertise matching | Relevant submissions first; waiting-time urgency visible. |
| No acceptance-rate leaderboard | Avoid incentivizing careless approvals. |
| Reuse P11/P12 | Queue manages assignment; P11 decides; P12 issues evidence. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
