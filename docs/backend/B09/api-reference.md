# B09 API Reference

93 operations / 76 new paths under `/api/v1/curriculum/*` and
`/api/v1/learning/*`. Full table: `docs/api/api-reference.md` (B09 section)
and `docs/api/openapi.yaml` (Curriculum tag, 405 paths / 492 ops total).
Errors use the B00 envelope; notable codes: CURRICULUM_FORBIDDEN,
SLUG_TAKEN, VERSION_CONFLICT, DRAFT_CONFLICT, STALE_REVIEW, NOT_APPROVED,
QUALITY_GATE_FAILED, PREREQUISITE_CYCLE, ATTEMPTS_EXHAUSTED.
