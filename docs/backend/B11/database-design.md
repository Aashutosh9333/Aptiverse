# B11 Database Design

195 Prisma models (175 + 20). Migration
`20261226000000_b11_help_support_policies_status` is additive and
non-destructive: existing tickets/messages preserved, statuses mapped
(open→OPEN, pending→WAITING_USER, resolved→RESOLVED, closed→CLOSED,
category general→other).

## New models
Support: `SupportTicketMessageRevision`, `SupportTicketAttachment`,
`SupportTicketAssignment`, `SupportTicketEvent`,
`SupportTicketSatisfaction`.
KB: `HelpCategory`, `HelpArticle`, `HelpArticleVersion`, `HelpTag`,
`HelpArticleTag`, `HelpArticleRelation`, `HelpArticleFeedback`,
`HelpArticleViewDaily`, `HelpFaq`.
Policies: `PolicyDocument`, `PolicyVersion`, `PolicyAcceptance`,
`CookieConsent`. Status: `ServiceIncident`, `ServiceIncidentUpdate`.

## Invariants
- Unique slugs (category/article/FAQ/policy), policy keys, ticket public
  numbers (`SUP-…`), one draft version per article/policy (partial unique),
  one feedback per article+user/guest-key, one acceptance per user+version,
  one satisfaction per ticket.
- CHECK constraints: ticket owner XOR guest; feedback owner XOR guest key;
  lifecycle/priority/category enums.
- DB triggers: append-only ticket events/assignments/policy acceptances;
  published article/policy versions immutable (status-only supersession).
- Generated weighted `tsvector` + GIN on HelpArticle/HelpFaq/PolicyVersion;
  trigram title index; active-ticket queue partial index.
- UTC timestamps; multi-write flows transactional; optimistic `version`
  columns on tickets/categories/articles/FAQs.
- Attachments: opaque storage keys, SHA-256, restricted download only.
- Article views aggregate-only daily counts; no user/IP stored.
