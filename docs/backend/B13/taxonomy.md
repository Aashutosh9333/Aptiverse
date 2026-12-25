# B13 Research — Taxonomy

`ResearchTopic` is the scholarly taxonomy, deliberately separate
from B01 `Topic` (lesson identity), B02 `Skill`/`Technology`
(project tech catalogue) and B12 `CommunityTag` (discussion
namespace) — reusing any of them would corrupt their semantics.

## Surface
- `GET /topics` — topic list with paper counts.
- `POST/DELETE /topics/:slug/follow` — `ResearchTopicFollow`.
- Catalogue filter `GET /papers?topic=`; paper↔topic joins in
  `ResearchPaperTopic`; shared topics feed related-papers overlap.

Seed ships 6 topics. Topics classify canonical metadata only; they
carry no per-user state beyond follows.
