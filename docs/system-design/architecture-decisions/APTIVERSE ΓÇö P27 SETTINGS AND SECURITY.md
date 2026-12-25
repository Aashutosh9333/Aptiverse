# APTIVERSE — P27 SETTINGS AND SECURITY

## Purpose
Centralized account management: personal information, authentication, security, privacy, appearance, learning preferences, notifications, connected integrations, account data.

## Route
`/settings`

## Resources
- Design image: `../designs/P27-screen.png`
- System design SVG: `../svg/P27-p27.svg`

## Database entities (proposed)
users, user_profiles, accounts, sessions, verifications, two_factor, passkeys, security_events, user_preferences, learning_preferences, career_preferences, privacy_preferences, notification_preferences, messaging_preferences, integration_authorizations, organization_memberships, user_blocks, data_export_requests, account_deletion_requests, audit_logs. Auth entities follow actual Better Auth schema/plugins — no incompatible duplicate tables.

## Important architecture decisions

| Decision | Reason |
|---|---|
| Centralized settings workspace | Avoid fragmented account management |
| Categorized settings navigation | Support additional features without creating unnecessary pages |
| Better Auth integration | Avoid maintaining a parallel authentication system |
| Server-side privacy enforcement | Prevent unauthorized information disclosure |
| TOTP and optional passkeys | Support stronger authentication methods |
| Recent authentication | Protect sensitive account operations |
| Server-side session revocation | Ensure revoked sessions cannot continue accessing the platform |
| Shared theme configuration | Maintain consistency across all 40 planned screens |
| Separate personal and organization settings | Preserve role and permission boundaries |
| Shared P26 messaging preferences | Avoid duplicate communication settings |
| Shared P18–P19 visibility controls | Maintain consistent portfolio privacy |
| Minimum OAuth permissions | Reduce unnecessary third-party access |
| Asynchronous data exports | Support larger account datasets |
| Dedicated account deletion workflow | Prevent accidental destructive operations |
| No arbitrary security score | Avoid misleading security assurances |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
