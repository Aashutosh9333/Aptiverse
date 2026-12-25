# B08 Settings Registry (one owner per setting)
Source of truth: `SETTINGS_REGISTRY` in `apps/api/src/modules/settings/core.ts`
(unit-tested for duplicate keys). Scope distinguishes account/device/
security/ui; organization settings stay in B06, never in personal settings.

| Key | Category | Owner | Persistence | Default | Scope |
|---|---|---|---|---|---|
| general.name | general | BetterAuth+B04 | User.name/UserProfile.displayName | account name | account |
| general.username | general | B04 | UserProfile.handle | none | account |
| general.email | general | BetterAuth | User.email | account email | security |
| appearance.theme | appearance | B08 | UserPreference.theme | SYSTEM | account |
| appearance.density | appearance | B08 | UserPreference.density | comfortable | account |
| appearance.sidebar | appearance | B08 | UserPreference.sidebar | remember | account |
| appearance.reduceMotion | appearance | B08 | UserPreference.reduceMotion | false | account |
| localization.language | localization | B08 | UserPreference.language | en | account |
| localization.timezone | localization | B08 | UserPreference.timezone | Asia/Kolkata | account |
| localization.dateFormat | localization | B08 | UserPreference.dateFormat | DD MMM YYYY | account |
| localization.timeFormat | localization | B08 | UserPreference.timeFormat | 12h | account |
| localization.weekStartsOn | localization | B08 | UserPreference.weekStartsOn | monday | account |
| accessibility.fontScale | accessibility | B08 | UserPreference.fontScale | 100 | account |
| accessibility.highContrast | accessibility | B08 | UserPreference.highContrast | false | account |
| accessibility.focusHighlight | accessibility | B08 | UserPreference.focusHighlight | true | account |
| auth.password | auth | BetterAuth | Account.password (hash) | none | security |
| auth.twoFactor | security | BetterAuth | TwoFactor/User.twoFactorEnabled | disabled | security |
| sessions.active | sessions | BetterAuth | Session | current only | security |
| connected.google | connected | BetterAuth | Account(providerId=google) | not connected | security |
| connected.github | connected | BetterAuth | Account(providerId=github) | not connected | security |
| privacy.profileVisibility | privacy | B04 | UserProfile.visibility | private | account |
| privacy.portfolioVisibility | privacy | B04 | Portfolio.visibility | private | account |
| privacy.activityVisibility | privacy | B08 | PrivacyPreference.activityVisibility | private | account |
| privacy.learningVisibility | privacy | B08 | PrivacyPreference.learningVisibility | private | account |
| privacy.locationVisible | privacy | B08 | PrivacyPreference.locationVisible | false | account |
| privacy.searchDiscoverable | privacy | B08 | PrivacyPreference.searchDiscoverable | true | account |
| privacy.recruiterDiscoverable | privacy | B08/B06 | PrivacyPreference.recruiterDiscoverable | false | account |
| privacy.evidenceDefault | privacy | B08/B03 | PrivacyPreference.evidenceDefaultVisibility | private | account |
| notifications.matrix | notifications | B08 | NotificationPreference | see NOTIFICATION_DEFAULTS | account |
| notifications.quietHours | notifications | B08 | NotificationSchedule | off 22:00-07:00 | account |
| notifications.digest | notifications | B08 | NotificationSchedule.digest | off | account |
| messaging.preferences | messaging | B07 | MessagingPreference | connections | account |
| messaging.blocked | messaging | B07 | UserBlock | none | account |
| learning.preferences | learning | B08/B01 | LearningPreference | 60min/day adaptive | account |
| developer.editor | developer | B08 | DeveloperPreference | 14px tab2 wrap | account |
| career.preferences | career | B08/B05 | CareerPreference | not open, salary private | account |
| data.export | data | B08 | DataExportRequest | none | security |
| lifecycle.state | lifecycle | B08 | AccountLifecycle | active | security |
