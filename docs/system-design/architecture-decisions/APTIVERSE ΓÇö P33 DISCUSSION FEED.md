# APTIVERSE — P33 DISCUSSION FEED

## Purpose
Community discussion feed: ask technical questions, share knowledge, discuss engineering concepts, showcase projects, learn from other developers. Stack Overflow depth + GitHub discussions + Reddit discoverability + DEV writing experience. Expansion phase P33–P40 (Community, Research, Education, Career Development).

## Route
`/community`

## Resources
- Design image: `../designs/P33-screen.png`
- System design SVG: `../svg/P33-p33.svg`

## Important architecture decisions
- Feed types: Question / Discussion / Share Project / Article, with Unanswered/Trending/Accepted states.
- Tabs For You / Latest / Trending / Unanswered / Following / Saved; topic following drives personalization.
- Structured cards: code blocks, tags, linked learning path context, upvotes/replies/views, save/share.
- Accepted answers and helpful-contributor recognition without arbitrary reputation scores.
- Moderation via P31 reports; communication via P26; search via P13 infrastructure.
- Human-led moderation; no automated ranking claims.

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
