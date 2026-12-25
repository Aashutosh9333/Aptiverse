# APTIVERSE — P34 DISCUSSION THREAD

## Purpose
Single discussion thread with six content modes: Technical Question (answers/accepted), Engineering Discussion, Technical Article (TOC/comments), Project Showcase (evidence/feedback), Code Feedback (line references), Resource Sharing. Shared P33–P34 community domain, one authoritative database.

## Route
`/community/[threadId]`

## Resources
- Design image: `../designs/P34-screen.png`
- System design SVG: `../svg/P34-p34.svg`, `../svg/P34-p34-1.svg`

## Database entities (proposed)
discussions, discussion_revisions, discussion_replies, discussion_reply_revisions, discussion_votes, discussion_reply_votes, discussion_accepted_answers (one active per question; backend verifies answer belongs to question), discussion_bookmarks, discussion_reply_bookmarks, discussion_subscriptions, discussion_mentions, discussion_attachments, discussion_references, moderation_reports, audit_logs.

## API (base /api/v1/community)
GET /discussions/:id, GET/POST /discussions/:id/answers, GET/POST /replies/:id/children, PATCH/DELETE /replies/:id, PUT/DELETE /replies/:id/vote, PUT/DELETE /discussions/:id/accepted-answer, PUT/DELETE /replies/:id/bookmark, GET revisions (discussion/reply), GET participants, GET related, PUT/DELETE subscription. Reuse P33 creation/voting/bookmarks.

## Important architecture decisions

| Decision | Reason |
|---|---|
| Shared P33–P34 community domain | Single source of truth |
| Six content rendering modes | Avoid unnecessary independent pages |
| Reusable Tiptap editor | Consistent technical writing experience |
| Parent-child reply relationships | Support nested collaboration |
| Limited visual nesting | Maintain mobile readability |
| Transactional answer acceptance | Prevent conflicting accepted solutions |
| Independent publication and resolution states | Simplify moderation and question workflows |
| Stable contribution anchors | Direct answer and reply sharing |
| Cursor-based pagination | Support large discussion threads |
| Persistent drafts | Prevent accidental content loss |
| Revision history | Preserve content accountability |
| Shared moderation infrastructure | Centralized trust and safety |
| Separate community and formal engineering reviews | Protect engineering evidence integrity |
| Server-side authorization | Prevent unauthorized mutations |

## Global rules applying to this page
- DEVNOTES design tokens exactly (light + dark); Plus Jakarta Sans / Inter / JetBrains Mono.
- Sample/fictional data labelled honestly; delivery is not completion.
- Backend enforces authorization, privacy and evidence eligibility; frontend state is never authoritative.
- Proper component architecture: named components/tabs/sections/drawers/dialogs/hooks/services/types/utils with real code; page file is composition only.
