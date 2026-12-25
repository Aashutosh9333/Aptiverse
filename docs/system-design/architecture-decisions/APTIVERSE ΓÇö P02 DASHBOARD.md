# APTIVERSE — P02 DASHBOARD

## Purpose
Personal dashboard inside AppShell: continue learning, plan, activity, streak, quick access.

## Route
`/home`

## Resources
- Design image: `../designs/P02-screen.png`
- System design SVG: **Missing — to be provided by Aashutosh**

## Important architecture decisions

| Decision | Reason |
|---|---|
| Shared AppShell | One shell for all app pages: sidebar, search/Ctrl-K, account, notifications, theme. |
| Dual-mode data | Demo store locally; API mode hydrates from server state when signed in. |
| No silent mock fallback | Connected vs demo state labelled in account panel. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
