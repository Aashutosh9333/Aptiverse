# P12 — Evidence record

Route: `/evidence/[evidenceId]`

Access: Owner or permitted viewer

After approval, show contribution, checks, attribution and status. Offer time-limited access, public opt-in and revocation to the owner.

Edge case: Pending approval has no evidence ID. Deny expired grants. Omit notes and non-shared fields.

## Structure

- `EvidenceRecord.tsx` — composition only. Renders the store-backed
  `LiveEvidence` panel (`components/mock/LiveJourney`: live visibility /
  portfolio / revoke share link / export evidence JSON) above the
  illustrative EVD-1042 record.
- `components/` — top bar, header, accepted banner, metrics, tabs,
  contribution / skills / technical-decisions / criteria-table /
  artifacts / implementation-preview / reviewer-assessment / journey
  sections, and the details / owner / showcase / visibility / source /
  integrity rail cards.
- `hooks/useEvidenceRecord.ts` — tab, visibility, portfolio and copy state
  for the illustrative record.
- `data/record.mock.ts` — EVD-1042 fixture (skills, decisions, criteria,
  artifacts, implementation code, visibility options, journey).
- `types/record.types.ts` — shared types.
