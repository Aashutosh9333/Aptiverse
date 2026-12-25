# APTIVERSE — P31 MODERATION CASE

## Purpose
Dedicated investigation/decision workspace. P30 manages the queue; P31 investigates individual reports, reviews evidence, applies policies, communicates, records decisions, manages appeals.

## Route
`/admin/reports/[reportId]`

## Resources
- Design image: `../designs/P31-screen.png`
- System design SVG: `../svg/P31-p31.svg`

## Action framework
No Action · Request Information · Educational Guidance · Request Correction · Warning · Restrict Visibility · Remove Content · Pause Job Listing · Temporary Account Restriction · Account Suspension · Escalation · Decision Reversal. Actions depend on documented findings, applicable policies, moderator permissions.

## Database entities (proposed)
moderation_cases, moderation_reports, moderation_case_reports, moderation_resource_snapshots, moderation_evidence, moderation_evidence_reviews, moderation_assignments, moderation_collaborators, policy_documents, policy_versions, moderation_case_policies, moderation_checklist_items, moderation_notes, moderation_information_requests, moderation_escalations, moderation_decisions, moderation_decision_approvals, moderation_enforcement_actions, moderation_appeals, moderation_appeal_decisions, moderation_case_events, audit_logs. Reuse P30 entities.

## Important architecture decisions

| Decision | Reason |
|---|---|
| Shared P30 administrative shell | Consistent administrative experience |
| Dedicated investigation workspace | Separate detailed investigations from queue management |
| Resource-specific adapters | Support multiple moderation categories without duplicate systems |
| Immutable resource snapshots | Preserve the original reported content |
| Protected reporter references | Maintain reporter privacy |
| Versioned policy references | Identify the policy applicable to each decision |
| Structured investigation checklist | Improve investigation consistency |
| Multi-step decision drawer | Reduce accidental enforcement |
| Human-led decision-making | Prevent unsupported automated enforcement |
| Independent approval workflow | Protect high-impact administrative actions |
| Separate internal notes | Prevent confidential information leakage |
| Appeal and reversal support | Enable correction of moderation decisions |
| Append-only audit history | Maintain administrative accountability |
| P26 Inbox integration | Reuse platform communication infrastructure |
| P32 policy integration | Maintain a centralized source of platform policies |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
