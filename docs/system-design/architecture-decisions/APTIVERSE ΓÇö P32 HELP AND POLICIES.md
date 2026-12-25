# APTIVERSE — P32 HELP AND POLICIES

## Purpose
Centralized Help Center: documentation, FAQs, technical support, support tickets, platform policies, community guidelines, privacy information, moderation appeals. P32 is user-facing; P26/P30/P31 handle communication/administration/moderation.

## Route
`/info/[slug]` (help center; public guest access)

## Resources
- Design image: `../designs/P32-screen.png`
- System design SVG: `../svg/P32-p32.svg`

## Database entities (proposed)
help_categories, help_articles, help_article_versions, help_article_audiences, faq_entries, article_feedback, support_tickets, support_ticket_messages, support_ticket_attachments, support_ticket_events, policy_documents, policy_versions, policy_acknowledgments, moderation_reports, moderation_appeals, privacy_requests, release_notes, release_note_items, public_incident_updates. Reuse P27/P30/P31 entities.

## Important architecture decisions

| Decision | Reason |
|---|---|
| Unified Help Center | Centralized documentation and support |
| Public documentation access | Users can find help before registration |
| Shared P13 search infrastructure | Avoid duplicate search systems |
| Reusable documentation reader | Consistent articles and guides |
| P26 Inbox integration | Shared communication infrastructure |
| P30 support administration | Centralized support management |
| P31 moderation integration | Unified report and appeal lifecycle |
| Versioned platform policies | Preserve policy history and accountability |
| P27 privacy integration | Avoid duplicate account management workflows |
| Public-safe service status | Provide transparency without exposing infrastructure |
| Contextual help links | Provide relevant help across all modules |
| SEO-friendly documentation | Improve public discoverability |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
