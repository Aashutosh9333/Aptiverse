# B13 Research — Citations

Six deterministic hand-implemented styles: **APA, MLA, Chicago,
IEEE, Harvard, Vancouver**. Citation.js was evaluated and not
adopted (see provider-integrations.md).

## Endpoints
- `GET /papers/:id/citation?style=apa|mla|chicago|ieee|harvard|vancouver&locator=`
  — formatted citation + `missingFields`.
- `POST /citations`, `GET /citations` — saved citations
  (`ResearchCitation`: style, key, locator, formatted text). The row
  preserves what the user actually saved/copied even if canonical
  metadata is later corrected.

## Honesty rules
- Formatters never invent metadata: absent volume/pages/publisher
  are reported in `missingFields`, not filled with placeholders.
- Author order comes from `ResearchPaperAuthor` position; et-al
  rules are per-style and deterministic (unit-tested).
- Limitation: hand formatters cover the six fixed styles, not full
  CSL; arbitrary styles would need the Citation.js revisit.
