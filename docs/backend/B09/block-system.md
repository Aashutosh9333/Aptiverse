# Block System

Block types: paragraph (optional Tiptap richText), heading, list, checklist,
quote, callout, table (equal-width rows), code (language/filename/
explanation/expectedOutput/copyable), image (url/assetId/alt/caption),
diagram (Mermaid source), video, resource, divider, quiz, exercise,
objective, summary, plus legacy terminal/file-tree for P29 compatibility.
Each block has a stable id; duplicate ids rejected. Insert/edit/delete/
duplicate/reorder are editor operations on the draft document, persisted by
autosave. Unsupported types fail schema validation (422) — never rendered
as raw HTML. Learner serialization strips quiz answer/explanation.
