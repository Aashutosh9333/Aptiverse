# APTIVERSE — P06 NOTES AND WORKSPACE

## Purpose
Three-pane notes workspace with Tiptap rich text, markdown, preview.

## Route
`/workspace`

## Resources
- Design image: `../designs/P06-screen.png`
- System design SVG: **Missing — to be provided by Aashutosh**

## Important architecture decisions

| Decision | Reason |
|---|---|
| One universal block editor | Tiptap; every node must exist in editor, backend allowlist and renderer. |
| JSONB + schema_version + revision | Autosave with conflict detection (409), soft delete. |
| Official vs personal separation | Personal notes never overwrite official material. |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
