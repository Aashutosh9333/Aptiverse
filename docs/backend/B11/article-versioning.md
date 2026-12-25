# Article Versioning

- One DRAFT `HelpArticleVersion` per article; published snapshot lives on
  `HelpArticle`, so draft edits never leak publicly.
- Save draft (base-version conflict detection), preview in P30, publish
  (explicit `admin.help.publish`), archive/restore.
- Monotonic version numbers, author/publisher attribution, change notes,
  audit entries, compare (added/removed/changed blocks), restore copies a
  historical version into a new draft — history is never rewritten.
- Published/superseded versions immutable by DB trigger.
