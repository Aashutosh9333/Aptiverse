# B13 Research — Open Access & Licensing

## OA classification from evidence only
A PDF link alone does not prove open access; an OA flag or an open
license does. States are derived from provider evidence
(`ResearchAccessLocation` rows carry license + OA-evidence flag +
source) and surfaced as `oaStatus` on the canonical paper.

## Rules
- `RESTRICTED` is admin-only, never inferred from missing evidence.
- arXiv free-to-read ≠ redistribution license; the license field
  says what is actually permitted, and absence of a license means
  rights are not granted.
- A private user upload does not change canonical OA status.
- **No paywall bypass**: access locations are links to the
  publisher/provider landing or PDF location; the platform never
  fetches, proxies or re-hosts publisher full text.
- No copyrighted PDFs are seeded. Seed abstracts are empty rather
  than reproduced text (Crossref abstracts remain publisher/author
  copyright; OpenAlex/arXiv metadata is CC0).
- Collections and institution views share metadata + source links
  only, so sharing a collection never redistributes a paper.
