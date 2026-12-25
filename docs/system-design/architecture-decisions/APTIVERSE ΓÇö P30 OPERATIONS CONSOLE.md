# APTIVERSE — P30 OPERATIONS CONSOLE

## Purpose
Centralized administration/operations control center: users, content, organizations, reviews, hiring, moderation, system health, configuration, security from one workspace.

## Route
`/admin`

## Resources
- Design image: `../designs/P30-screen.png`
- System design SVG: `../svg/P30-p30.svg`

## Permission matrix (proposed)
Roles: Super Admin, Platform Admin, Moderator, Support Agent, Ops Engineer across overview/users/organizations/content/moderation/health/jobs/security/audit/flags/roles/settings/support. Even Super Admin subject to privacy, audit, sensitive-action safeguards. Full matrix in P30 spec (chat 24 Dec 2026).

## Database entities (proposed)
roles, permissions, role_permissions, user_roles, account_restrictions, audit_logs, security_events, moderation_cases, moderation_reports, moderation_appeals, feature_flags, feature_flag_versions, platform_settings, system_health_checks, operational_incidents, incident_updates, job_execution_records, ai_usage_records, announcements, support_tickets, support_ticket_messages, analytics_daily_metrics. Reuse existing tables; high-volume telemetry may move to dedicated observability.

## Important architecture decisions

| Decision | Reason |
|---|---|
| Centralized Operations Console | Manage the entire platform from one administrative workspace |
| Dedicated administrative shell | Separate ordinary user and administrative workflows |
| Tabs, subroutes and drawers | Avoid generating dozens of independent admin UI designs |
| Shared domain services | Prevent duplicate business logic and database records |
| Granular RBAC | Enforce least-privilege access |
| Server-side authorization | Protect against unauthorized API access |
| Append-only audit history | Maintain administrative accountability |
| Sensitive action confirmation | Reduce accidental destructive operations |
| Feature flags | Enable controlled feature releases |
| Aggregate analytics | Improve performance and protect user privacy |
| Actual service monitoring | Avoid misleading system health indicators |
| P31 dedicated moderation workspace | Separate queue management from detailed investigations |
| P32 support integration | Connect administrative support with user-facing help |
| Human-led administrative decisions | Prevent unsafe automated enforcement |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
