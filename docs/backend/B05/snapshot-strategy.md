# Snapshot Strategy

Submission (one transaction): eligibility re-check at submission time,
candidate fields, consent, screening validation, document/evidence/
project ownership re-validation, status DRAFT→SUBMITTED, immutable
ApplicationSnapshot (candidate info, profile snapshot if explicitly
included, document metadata, selected evidence/projects, job/org
identity, consent), answer snapshots, status history, notification,
activity. Snapshot is the audit record of what was shared; live
privacy/revocation still overrides display (revoked evidence is not
displayable as verified). Draft edits after submission are locked
(409); submitted documents are retained with the application.
