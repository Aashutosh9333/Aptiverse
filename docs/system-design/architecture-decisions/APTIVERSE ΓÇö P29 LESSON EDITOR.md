# APTIVERSE — P29 LESSON EDITOR

## Purpose
Professional technical content authoring: instructors create lessons with theory, code, interactive exercises, diagrams, quizzes, resources, assignments. P28 manages structure; P29 authors individual lessons.

## Route
`/studio/topics/[topicId]`

## Resources
- Design image: `../designs/P29-screen.png`
- System design SVG: `../svg/P29-p29.svg`

## Content blocks
Rich Text, Code Examples (Monaco), Interactive Coding, Quizzes, Technical Diagrams (Mermaid), Educational Callouts, Media, Resources, File Structure, AI Content. One authoritative lesson document; separate editable drafts; immutable published versions. Tech: Tiptap, Monaco, Mermaid, dnd-kit, Zustand, Zod, PostgreSQL JSONB, Prisma, Express, Better Auth, isolated execution workers, Vitest, Playwright.

## Important architecture decisions

| Decision | Reason |
|---|---|
| Three-pane IDE-style workspace | Efficient technical content authoring |
| Collapsible application navigation | Maximize editing space |
| Tiptap + Monaco | Support both educational writing and technical code |
| Structured block-based content | Enable extensible lesson types |
| Canonical JSON document | Prevent conflicting content representations |
| Shared P05 lesson renderer | Ensure preview and learner experience remain consistent |
| AI-generated drafts | Accelerate content creation while preserving instructor control |
| Debounced autosave | Reduce accidental content loss |
| Stable content block IDs | Support comments, reordering and version comparisons |
| Immutable published versions | Protect curriculum consistency |
| Isolated execution workers | Prevent untrusted code from compromising the API |
| Shared P28 publishing infrastructure | Avoid duplicate content management systems |
| Focus mode | Provide distraction-free writing |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
