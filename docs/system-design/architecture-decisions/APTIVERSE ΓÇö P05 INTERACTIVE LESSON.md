# APTIVERSE — P05 INTERACTIVE LESSON

## Purpose
Lesson with practice, resources, notes, discussion tabs; Monaco playground.

## Route
`/learn/[pathSlug]/[topicId]`

## Resources
- Design image: `../designs/P05-screen.png`
- System design SVG: **Missing — to be provided by Aashutosh**

## Important architecture decisions

| Decision | Reason |
|---|---|
| Guest-readable lessons (planned) | Public lessons need no session; save triggers guest/account. |
| Code runs in browser only | Learner code never executed in API process; worker sandbox is future hardening. |
| Notes beside lesson | Split-view topic notes are the core differentiator. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
