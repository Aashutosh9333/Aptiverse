# B04 Evidence Strategy

- Showcase selections (`PortfolioEvidence`) reference B03 `SkillEvidence`;
  only the owner's evidence can be selected (cross-user id → 404).
- Public eligibility re-checked live: accepted + not revoked + evidence
  visibility not Private + selection visibility public. Revoked/private
  evidence never appears publicly, even inside a published snapshot.
- Evidence metadata is not editable from the portfolio; removing a
  selection never deletes the underlying evidence/submission.
- Project/contribution showcase likewise: aptiverse rows derive
  metadata/status live (verified / in-progress / completed), external rows
  are self-reported, removal never deletes enrollment/submission.
- URLs are validated safe-external links; repository contents are never
  fetched or executed.
