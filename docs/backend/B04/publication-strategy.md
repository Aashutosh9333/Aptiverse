# B04 Publication Strategy

- States: draft → published → unpublished (republish allowed). Draft edits
  are never public; publish is atomic (snapshot + denormalized search
  fields + history row + status flip in one transaction).
- Publish gate: handle required, display name + headline required,
  restricted profiles cannot publish, optimistic concurrency via `version`
  (`VERSION_CONFLICT` 409).
- Snapshot carries draft/profile versions for editor dirty detection.
- Unpublish clears denormalized published fields immediately; snapshot is
  retained only as publication history, never served.
- Snapshot is NOT authoritative for eligibility: every public read
  re-checks live revocation, item visibility/deletion, project/contribution
  status, restriction/ban and re-derives skill verification. Revoking
  evidence removes it (and drops level 3) from the live public page
  without republishing — integration-tested.
- History: `GET /me/portfolio/publications`.
