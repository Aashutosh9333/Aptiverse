# APTIVERSE — P36 PAPER NOTEBOOK

## Purpose
Dedicated workspace for reading, understanding, annotating and applying research papers: advanced PDF reader, annotations, structured notebook, source-grounded AI assistant, mathematical explanations, citations, references explorer, research-to-engineering links. Core PDF/annotation infrastructure before advanced AI; reliable anchoring/persistence/authorization first.

## Route
`/research/[paperId]`

## Resources
- Design image: `../designs/P36-screen.png`
- System design SVG: `../svg/P36-p36.svg`, `../svg/P36-p36-1.svg`

## Database entities (proposed)
Reuse P35 tables. research_notebooks, research_notes, research_note_versions, research_annotations, research_annotation_anchors, research_bookmarks, research_reading_sessions, research_reading_progress, research_questions, research_question_answers, research_document_segments, research_source_references, research_ai_sessions, research_ai_messages, research_ai_source_references, research_notebook_exports, research_project_links. Consolidate overlapping P06/P07/P35 entities in final Prisma schema.

## API (base /api/v1/research)
GET /papers/:id/notebook, /document, /document/access, /outline; CRUD annotations/notes/bookmarks/questions; GET /notes/:id/versions; PUT reading-progress; GET references; POST project-links, exports; GET /exports/:id. Reuse P35 citation/AI/collection APIs.

## Development priorities
1 PDF reader/nav/zoom/loading (Essential), 2 highlights/annotations/bookmarks (Essential), 3 notes/autosave/progress (Essential), 4 citations/references/export (High), 5 source-grounded AI (High), 6 math/diagram explanations (Advanced), 7 research-to-project (Advanced), 8 collaboration/semantic retrieval (Later).

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
