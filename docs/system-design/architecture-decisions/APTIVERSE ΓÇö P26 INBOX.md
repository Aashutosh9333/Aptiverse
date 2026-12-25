# APTIVERSE — P26 INBOX

## Purpose
Centralized communication connecting learning, projects, open-source, reviews, recruitment and support. One unified messaging infrastructure with context-aware conversations — no separate chat per module.

## Route
`/inbox`

## Resources
- Design image: `../designs/P26-screen.png`
- System design SVG: `../svg/P26-p26.svg`

## Database entities (proposed)
conversations, conversation_participants, conversation_contexts, conversation_preferences, conversation_requests, messages, message_revisions, message_attachments, message_reactions, message_references, conversation_read_positions, message_delivery_receipts, user_blocks, message_reports, notifications, audit_logs. Existing entities (projects, evidence, applications, users) referenced, never duplicated. Durable persistence precedes acknowledgement and real-time distribution.

## Important architecture decisions

| Decision | Reason |
|---|---|
| Unified messaging infrastructure | Avoid separate chat systems for each module |
| Three-pane desktop layout | Efficient communication with contextual information |
| Collapsible details pane | Maximize available message space |
| Context-aware conversations | Connect messages with jobs, projects and reviews |
| Structured message cards | Support domain-specific actions without duplicating records |
| REST + WebSocket | Combine durable operations with real-time communication |
| PostgreSQL persistence | Reliable message history |
| Idempotent message sending | Prevent duplicate messages during retries |
| Cursor-based pagination | Support long conversations efficiently |
| Participant-specific preferences | Independent pinning, muting and archiving |
| Secure attachment storage | Protect private documents |
| Shared P12 evidence references | Maintain authoritative evidence validity |
| Shared P22–P25 recruitment records | Synchronize hiring communication |
| P30–P31 moderation integration | Centralize reporting and moderation |
| No voice/video calling in initial Beta | Reduce unnecessary infrastructure complexity |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
