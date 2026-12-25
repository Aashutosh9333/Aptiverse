# Decisions & Appeals

Decision types: NO_VIOLATION, INSUFFICIENT_EVIDENCE, WARNING,
RESTRICTION, REMOVAL, FEATURE_RESTRICTION, TEMP_SUSPENSION,
PERMANENT_SUSPENSION, ESCALATE. Permanent suspension creates a pending
dual-control approval; nothing is enforced until a second admin
approves. Appeals: `GET /moderation-appeals/eligible`,
`POST /moderation-appeals` (enforcementId + explanation ≥10 chars),
`GET /moderation-appeals/mine`; one active appeal per
appellant+enforcement (partial unique). Suspended users re-login and
reach appeal endpoints only. Decision independence: the original
decision-maker cannot decide the appeal; moderator appeals are
assigned/claimable only. Outcomes uphold/modify/reverse; modify reverses
and applies the replacement; appellant notified; original decision
history preserved (non-destructive).
