# B15 Database Design

Status: implemented build-only (full regression after B18). Not production, not deployed.
Honesty rules: readiness = Career Preparation Readiness (never hiring probability);
self-reported != verified; ATS = heuristic; no auto-application; AI unavailable (B17 skipped for now, next version).

255 -> 275 models (+20), migration 20261230000000_b15_career (additive).
FKs + ownership indexes, unique version numbers, optimistic-concurrency
revisions, CHECK enums/invariants (share exactly-one-document, no
self-share, score ranges), UTC timestamps, soft-delete for resumes/
cover letters so application snapshots stay intact.
