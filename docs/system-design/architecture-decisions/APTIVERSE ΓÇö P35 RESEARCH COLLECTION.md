# APTIVERSE — P35 RESEARCH COLLECTION

## Purpose
Discover research papers, organize technical knowledge, study academic literature, maintain citations, connect research with practical projects. Core: discovery, personal library, collections (personal/nested/collaborative), reading management, citation management, AI research assistant (source-grounded), research relationships, Paper Notebook (P36).

## Route
`/research`

## Resources
- Design image: `../designs/P35-screen.png`
- System design SVG: `../svg/P35-p35-1.svg`

## Database entities (proposed)
research_papers (canonical), research_paper_identifiers, research_authors, research_paper_authors, research_publication_venues, research_paper_versions, research_paper_files, research_library_entries, research_collections, research_collection_members, research_collection_papers, research_tags, research_paper_tags, research_reading_progress, research_reading_queue, research_notes, research_annotations, research_citation_edges, research_references, research_import_jobs, research_ai_sessions, research_ai_source_references. Key: one canonical paper in many users/collections without exposing private notes/documents.

## API (base /api/v1/research)
GET /library, /overview, /discover, /papers/:id, /papers/:id/related; POST /imports, GET /imports/:id; POST/PATCH/DELETE /library; CRUD /collections + papers membership; GET/POST/PATCH /reading-queue; PUT /papers/:id/reading-progress; GET /notes; POST /citations/format, /citations/export, /comparisons, /assistant/sessions + messages; GET members, POST invitations.

## Technologies (proposed)
Essential: PDF.js (P36), Citation.js/CSL, PostgreSQL FTS. High: Crossref, OpenAlex, arXiv APIs, secure file storage. Optional: Semantic Scholar, Unpaywall. Later: BullMQ+Redis, pgvector, React Flow. Verify provider access/licensing/quotas/costs before use. Core first: library, PDF import, collections, citations, reading progress; AI/semantic/graph incremental.
- Licensing: third-party papers only where license permits; else metadata + link + personal notes.

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
