# B04 Database Design

18 new models (51 → 69), additive migration
`20261224400000_b04_portfolio_profiles` (generated against a throwaway
shadow DB, never the test DB; B01 searchVector index/default drops stripped
per B01–B03 pattern). Non-destructive: no existing table dropped/rewritten.

Models: UserProfile, HandleHistory, Portfolio, PortfolioSection,
PortfolioSkill, PortfolioProject, PortfolioContribution, PortfolioEvidence,
EducationRecord, ExperienceRecord, CertificationRecord, SocialLink,
PortfolioPublication, PortfolioViewDaily, PortfolioViewReceipt, MediaAsset,
PortfolioContactMessage, PortfolioReport. Field detail:
`docs/database/data-dictionary.md` (B04 additions); diagram:
`docs/database/er-diagram.md`.

Key constraints/indexes:
- Unique normalized handle (case-insensitive uniqueness), trigram index.
- Unique (portfolioId, section key / normalized skill name / evidenceId),
  unique (userId, platform, normalizedUrl) for social links.
- CHECKs: visibility/status enums, date order, aptiverse-vs-external XOR
  subjects, non-negative analytics counts, media/report status.
- Generated `Portfolio.searchVector` tsvector over published snapshot text
  only + GIN index; draft text never enters search.
- Ordering via `position` with transactional two-phase reorder.
- UTC timestamps throughout; analytics keyed by UTC day.
