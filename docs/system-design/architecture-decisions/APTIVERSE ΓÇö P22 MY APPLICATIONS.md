# APTIVERSE — P22 MY APPLICATIONS

## Purpose
Candidate application tracking: active applications, drafts, interviews, offers, closed, pipeline view, actions and reminders.

## Route
`/applications`

## Resources
- Design image: `../designs/P22-screen.png`
- System design SVG: `../svg/P22-p22.svg`, `../svg/P22-p22-1.svg`

## Important architecture decisions

| Decision | Reason |
|---|---|
| List and pipeline views | Support different application tracking preferences |
| Context-preserving drawers | Avoid unnecessary pages |
| Shared application domain | Synchronize candidate and employer experiences |
| Read-only candidate pipeline | Prevent unauthorized recruitment stage changes |
| Application snapshots | Preserve original submitted information |
| Separate external tracking | Support applications outside Aptiverse |
| Interview scheduling | Centralize recruitment appointments |
| Assessment management | Track technical hiring tasks |
| Offer management | Support explicit applicant responses |
| Private reminders | Help developers manage deadlines |
| Status event history | Maintain reliable application timelines |
| Reuse P21 application wizard | Avoid duplicate application forms |
| Reuse P26 Inbox | Maintain one communication system |
| Role-based authorization | Protect applicant and employer information |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
