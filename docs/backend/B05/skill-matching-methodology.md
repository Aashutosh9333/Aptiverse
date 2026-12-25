# Skill Matching Methodology

Deterministic, explainable, no AI/protected attributes.
Required skills 70% + preferred 30% (redistributed if one set empty).
Per skill, using B04 3-level derivation: Verified evidence 1.0,
Learning-backed 0.8, Self-reported (claimed) 0.6, not represented 0.
Coverage % = weighted average × 100. Breakdown lists every skill with
representation, verification label, evidence ids and learning signals;
gaps list not-represented skills with a build-evidence suggestion.
"Not represented" means no Aptiverse signal — never "lacks the skill".
The % is signal coverage, NOT a hiring probability, and is never used
to auto-reject, auto-shortlist or auto-apply. Recommendations sort
eligible, not-yet-applied jobs by coverage then recency, with textual
reasons; new users get recent jobs + an explicit add-skills note.
Endpoints: `GET /jobs/:id/match`, `GET /jobs/:id/skill-gaps`,
`GET /jobs/recommended`.
