# Import / Export

Import formats: JSON hierarchy, Markdown lesson (bounded parser: headings,
lists, quotes, code/Mermaid fences, paragraphs), CSV draft paths
(title,description). Validate previews counts/duplicates; commit is
transactional and draft-only with attribution + audit. Size bounded by the
1MB JSON body limit. Export: JSON hierarchy/lesson, Markdown, CSV path
metadata — authorized roles only, and exports exclude learner data,
credentials, quiz answer keys, private tests and reference solutions.
Imported content is never executed.
