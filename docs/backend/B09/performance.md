# Performance

Bootstrap is bounded (paths/courses 200, modules 500, topics 1000) with
in-memory joins over indexed parent+position queries — no N+1 per row.
Tree/detail queries include ordered children in single Prisma includes.
Indexes: editorialStatus, moduleId+position, review status+assignee,
schedule status+scheduledFor, audit entity+createdAt. Autosave payload is
one document ≤1MB. Analytics uses groupBy/count aggregates. Cache
invalidation: none needed — reads hit PostgreSQL; publish is immediately
visible and unpublish immediately hides. Single-instance rate limiting
(B00) remains the scaling limit.
