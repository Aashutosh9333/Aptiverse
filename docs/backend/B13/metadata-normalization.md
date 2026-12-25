# B13 Research — Metadata Normalization

Every source (provider response, manual entry, BibTeX, RIS) is
normalized into one canonical shape before preview/persist, so dedupe,
citations and search see identical fields regardless of origin.

## Rules
- Identifiers normalized per kind (DOI lowercased/prefix-stripped,
  arXiv id canonicalized, ISBN/PMID/URL cleaned) — normalization is
  what makes the unique (kind, value) index a reliable dedupe key.
- Titles/authors whitespace- and punctuation-normalized for matching;
  display values keep the provider's form. Author family/given split
  feeds citation formatters and fuzzy dedupe; ORCID check-digit
  validated when present.
- Year/date, venue, publisher, volume/issue/pages, type, language,
  keywords mapped to canonical fields; unknown provider fields are
  dropped, never stored raw.
- Citation counts are provider-specific: stored with source +
  retrieved-at, always labelled, never merged across providers.
- Abstracts stored as returned (Crossref abstracts remain
  publisher/author copyright; OpenAlex/arXiv metadata is CC0). Seed
  papers ship empty abstracts rather than reproduced text.
- Missing metadata stays missing: formatters report `missingFields`
  and nothing is invented to fill gaps.
- Reuse of an existing canonical paper fills missing metadata only;
  existing/curated values win.
