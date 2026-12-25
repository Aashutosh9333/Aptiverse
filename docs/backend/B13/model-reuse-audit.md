# B13 Research — Model & Reuse Audit

Migration `20261229000000_b13_research` (additive). 17 new models,
238 → **255 total**. Free-string enums + Zod + DB CHECKs, consistent
with prior modules. Canonical paper is shared; private workspace is
per-user — that split drives every decision below.

## New models (why each exists)
1. **ResearchPaper** — canonical metadata (title, abstract, year/date,
   venue, publisher, volume/issue/pages, type, language, keywords,
   citation count + source + retrieved-at, OA status, license, source
   provider/URL, `published|restricted`, `isDemo`, service-maintained
   `searchText` + generated weighted `searchVector` FTS, title trigram
   index). No existing model holds scholarly metadata; B01 `Resource`
   is a saved link, not a bibliographic record.
2. **ResearchAuthor** — normalized name + optional unique ORCID
   (check-digit validated). Needed for citation formatting and dedupe;
   not a `User` (most authors have no account).
3. **ResearchPaperAuthor** — ordered authorship, unique
   (paper, position).
4. **ResearchIdentifier** — DOI/ARXIV/OPENALEX/SEMANTIC_SCHOLAR/PMID/
   ISBN/URL, normalized, unique (kind, value). This unique index *is*
   the exact-dedupe mechanism.
5. **ResearchAccessLocation** — landing/PDF links with license +
   OA-evidence flag + source. Links only; full text is never fetched.
6. **ResearchDocument** — owner-private uploaded PDF metadata (opaque
   storage reference, checksum, size, MIME, page-count estimate,
   version; unique owner+paper+version). Bytes live in the existing
   local-media storage adapter, not Postgres.
7. **ResearchCollection** — personal + B14 scopes
   (PERSONAL/INSTITUTION/DEPARTMENT/COHORT) with visibility; DB CHECK
   enforces scope-reference combinations. B01 `Collection` holds
   resources, not canonical papers, and has no institution scopes —
   extending it would have polluted both.
8. **ResearchCollectionItem** — ordered membership, unique
   (collection, paper).
9. **UserPaper** — private library row (status, favorite, tags,
   lastPage/lastPosition, opened/completed; unique user+paper).
10. **ResearchAnnotation** — private highlights/comments (page, kind,
    color, selectedText, comment, normalized rects, textQuote,
    document version).
11. **ResearchNotebook** — one per user+paper, markdown content,
    revision counter for optimistic-concurrency autosave. B01 `Note`
    is a general note; it has no paper scope, revision conflict, or
    citation-tied export.
12. **ResearchNotebookRevision** — append-only history (DB trigger
    blocks UPDATE/DELETE).
13. **ResearchCitation** — saved formatted citation + style + key +
    locator. Generation is deterministic from canonical metadata; the
    row preserves what the user actually saved/copied.
14. **ResearchRelation** — explicit RELATED/CITES edges, unique
    (from, to, kind), self-edge CHECK. The related endpoint also
    computes shared-topic/author overlap deterministically.
15. **ResearchTopic** — scholarly taxonomy. Rejected reuse: B01 `Topic`
    is lesson identity, B02 `Skill`/`Technology` is the project tech
    catalogue, B12 `CommunityTag` is the discussion namespace. None fit
    without corrupting their semantics.
16. **ResearchPaperTopic** — paper↔topic join.
17. **ResearchTopicFollow** — user follows topic.

## Reuse (no new model)
- **Activity**: no `ResearchActivity` table. B01 `LearningActivity`
  with `entityType="research_paper"` and new types
  `research_paper_saved|completed`, `research_annotation_created`,
  `research_notebook_saved`.
- **Discussions**: B12 `DiscussionThread` + nullable
  `researchPaperId` FK (SetNull, indexed). Public, metadata only.
- **Reports**: B10 `ContentReport` + nullable `targetResearchPaperId`
  FK (Cascade, indexed) + `research_paper` target type. The B13
  migration also replaces `ContentReport_target_check` with the full
  exactly-one-target invariant (B10's CHECK predated B12 thread/post
  targets; B12 reports masked it by also setting `targetUserId`).
- **Save-as-resource**: B01 `Resource` + `SavedResource`, keyed by the
  paper's public URL.
- **Storage**: B04 `localMediaStorage`/`newStorageKey` (community
  attachment pattern: raw body, signature check, checksum).
- **Search**: B11 search service extended with `research_paper`
  (published metadata only; never private workspace content).
- **Authorization**: B14 institution context/permissions for scoped
  collections (+ new `institution.research.manage`, granted to
  `RESEARCH_COORDINATOR`); B10 `admin.content.remove` + audit chain
  for admin correction/restriction; B12 `assertCanParticipate` for
  discussions.
- **CSV**: existing formula-safe `toCsv`.

## Decisions
- **OA classification from evidence only**: a PDF link alone does not
  prove open access; an OA flag or open license does. `RESTRICTED` is
  admin-only, never inferred. arXiv free-to-read ≠ redistribution
  license. A private upload does not change canonical OA status.
- **Fuzzy dedupe never auto-merges** (see mapping doc).
- **Citation.js evaluated, not adopted**: MIT, but modular
  `@citation-js/*` + citeproc-js (CPAL 1.0) + CSL style bundle is
  heavy for six fixed styles; deterministic hand formatters report
  `missingFields` and never invent metadata. Revisit if users need
  arbitrary CSL styles.
- **Provider cache**: in-memory TTL (10 min, ≤500 entries), not a
  table — provider metadata is re-fetchable and canonical papers are
  the durable cache. Single-instance limitation documented.
- **Abstracts**: provider abstracts are stored as returned (Crossref
  abstracts remain publisher/author copyright; OpenAlex/arXiv metadata
  is CC0). Seed papers ship empty abstracts rather than reproduced
  text. No copyrighted PDFs seeded; the one demo paper is clearly
  fictional with no fake identifier.

## Seed (`seedB13`, idempotent, after `seedB14`)
6 topics; 5 real papers with verified identifiers (Attention Is All
You Need arXiv:1706.03762; BERT arXiv:1810.04805; Adam
arXiv:1412.6980; ResNet arXiv:1512.03385; Deep learning, Nature 2015,
DOI 10.1038/nature14539, PMID 26017442) + 1 fictional `isDemo` paper;
personal + institution + cohort collections; library/annotation/
notebook workspace for the fictional seeded coordinator; BERT→Attention
related edge. Double-seed verified stable.
