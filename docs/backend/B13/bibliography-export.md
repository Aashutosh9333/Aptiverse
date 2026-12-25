# B13 Research — Bibliography Export

`POST /bibliography` `{ paperIds xor collectionId, format, style? }`
→ JSON `{ format, style, count, contentType, content }`.

## Formats (6)
`bibtex`, `ris`, `csl-json`, `text`, `markdown`, `csv`.
- `text`/`markdown` render in the requested citation style
  (apa/mla/chicago/ieee/harvard/vancouver).
- CSV uses the existing formula-safe `toCsv` (spreadsheet formula
  injection neutralized).
- BibTeX/RIS round-trip with the bulk importers
  (`POST /import/bibtex`, `POST /import/ris`).
- Exactly one of `paperIds` / `collectionId`; collection export
  respects collection readability and filters restricted papers for
  non-admins. Export contains metadata only — never private notes,
  annotations or document contents.
