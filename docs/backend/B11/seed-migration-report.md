# Seed & Migration Report

Migration `20261226000000_b11_help_support_policies_status`: additive,
applied to sandbox test DB; existing B10 tickets preserved with status
mapping. Shadow DB was throwaway.

Seed (idempotent, create-if-absent, never overwrites author edits or
resurrects archived content):
- Run 1: B10 5 roles / 65 permissions; B11 10 categories, 14 published
  articles (+version 1, tags, related pairs), 12 published FAQs,
  9 policy drafts created.
- Run 2: B11 articles/FAQs/policy drafts created: 0 each.
- Verified counts: categories 10, published articles 14, published
  FAQs 12, policy documents 9, published policies 0, permissions 65.
- No fabricated acceptances, views, feedback or legal approval.
- Demo ticket `SUP-DEMO-0001` only via existing opt-in demo flow,
  labelled fictional, idempotent.
