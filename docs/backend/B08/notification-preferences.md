# B08 Notification Preferences
Categories: learning, reviews, career, messages, community, product,
security (essential: in-app/email cannot be disabled, enforced in API +
creation gate). Channels: in-app implemented and preference-gated at
creation in B03/B05 notify helpers; email/push preferences are stored but
delivery needs a configured provider (explicit in bootstrap + UI).
Quiet hours (IANA timezone, overnight + DST via Intl) and digest
(off/daily/weekly) persist; scheduled delivery is NOT running without an
operator scheduler — labelled in API (`schedulerAvailable:false`) and UI.
In-app list/read/read-all is owner-scoped with cursor pagination.
