# B18 Acceptance Matrix (DRAFT — coordinator owns final verdict)

Status key: READY · READY_WITH_LIMITATIONS · DISABLED_GATE (off by
design, labelled) · BLOCKED (needs provisioning/decision) ·
NOT_VERIFIED (built, regression pending). Nothing is deployed; no
production claim is made anywhere in this matrix.

| Area | Status | Evidence / limitation |
|---|---|---|
| B00 foundation | READY_WITH_LIMITATIONS | Own verdict + B18 phases 6–7 hardening; regression pending |
| B01 search/analytics | NOT_VERIFIED | Built; coordinator regression |
| B02 projects/workspace | NOT_VERIFIED | Built; legacy claims/tasks stubs remain (phase-03) |
| B03 reviews/evidence | NOT_VERIFIED | Built; evidence-grant stubs remain |
| B04 portfolio/public profile | READY_WITH_LIMITATIONS | SSR+SEO+JSON-LD verified part 3; `/p/:handle` API stub legacy |
| B05 jobs/applications | NOT_VERIFIED | Built; regression pending |
| B06 recruitment/ATS | NOT_VERIFIED | Built; regression pending |
| B07 messaging/realtime | READY_WITH_LIMITATIONS | Single-instance Socket.IO; local-FS attachments; 2-instance test open |
| B08 settings/privacy | READY_WITH_LIMITATIONS | Theme/a11y prefs wired; provider/scheduler limits |
| B09 curriculum/studio | READY_WITH_LIMITATIONS | Editor works; Tiptap lazy (159 kB); 7 unlabelled inputs open |
| B10 admin/RBAC/moderation | NOT_VERIFIED | Built; regression + MFA enrolment pending |
| B11 help/policies | READY_WITH_LIMITATIONS | SEO verified; policies legally unreviewed drafts |
| B12 community | NOT_VERIFIED | Weakest verification state; regression must cover |
| B13 research/PDF | READY_WITH_LIMITATIONS | PDF.js lazy; provider keys server-only |
| B14 institutions/cohorts | NOT_VERIFIED | Built; tenant scoping spot-checked only |
| B15 career/resume | READY_WITH_LIMITATIONS | AI coach labelled simulation |
| B16 practice/coding core | READY_WITH_LIMITATIONS | Core built; see execution row |
| Secure code execution | DISABLED_GATE | No isolated provider; honest EXECUTION_UNAVAILABLE (phase-12) |
| B17 AI engine | DISABLED_GATE | Skipped by founder decision; simulations labelled (phase-13) |
| API surface (798 paths/971 ops, 32 stubs) | READY_WITH_LIMITATIONS | Stubs documented; delete-or-decide list phase-03 |
| Database (290 models) | NOT_VERIFIED | Migrations additive; validate/migrate on real DB pending |
| Auth/authz + app security | READY_WITH_LIMITATIONS | Part-1 fixes; full CSP nonce policy + pen-test open |
| Redis/cache, storage, email, workers | DISABLED_GATE | Adapters + env gates built (phases 8–11); provisioning BLOCKED |
| Observability/SLO | BLOCKED | Hooks+health live; no exporter/uptime/alerts, no SLO measured |
| Backup/DR | BLOCKED | Scripts/runbook ready; no off-host backup or restore drill yet |
| Docker/CI-CD | NOT_VERIFIED | Files present; first green CI run + audit triage pending |
| Hosting/deploy | BLOCKED | Tier/domain/accounts not provisioned (phase-22); no deploy done |
| Privacy/legal (DPDP) | BLOCKED | Drafts only; professional review required (phase-23) |
| Frontend performance | READY_WITH_LIMITATIONS | Build measured; studio −127 kB; 3 routes 184–192 kB open |
| Responsive/dark (40 screens) | READY_WITH_LIMITATIONS | 172-load matrix 0 overflow; guest-state content provisional |
| Accessibility WCAG 2.2 AA | READY_WITH_LIMITATIONS | Fixes landed; contrast/target/heading items open; **no conformance claim** |
| SEO | READY_WITH_LIMITATIONS | Eligible-only verified; OG image + real domain pending |
| Dead interactions | READY_WITH_LIMITATIONS | Workspace/pagination fixed; ~90 handler-less buttons open |
| Error/offline/retry states | READY_WITH_LIMITATIONS | Root boundaries + offline banner; per-route boundaries open |

## Coordinator gate checklist
Full regression per testing-plan.md → recount stubs/dead buttons →
confirm gated labels in UI → then B18.67/68 verdict. Evidence today
supports at most **ENGINEERING COMPLETE–INFRA BLOCKED** for a limited
pilot after green regression; FULL PRODUCTION is not supportable.
