# B02 Authorization Policy

| Surface | Guest | Signed-in | Owner/enrolled | Reviewer |
|---|---|---|---|---|
| Catalogue/categories/recommendations | ✓ published public | + own private | — | — |
| Project detail/milestones/resources/workspace preview | ✓ public | ✓ public + own private | full workspace | — |
| Personal tabs (mine/saved/completed) | 401 | own only | — | — |
| Save/unsave, enroll, personal create | 401 | own | — | — |
| `/users/me/projects/:id*` reads/writes | 401 | 404 if not enrolled | own only | — |
| Workspace items / task progress / repository | 401 | 404 cross-user | own only | — |
| Submission revisions | 401 | own enrollment only | ✓ | — |
| Review decision | 401 | 403 | 403 self-review ban | ✓ (not own) |
| Search `type=project` | published public only | + saved/enrolled flags | — | — |

Rules:
- Ownership enforced in queries (userId-scoped), never by trusting frontend
  ids/roles. Cross-user access returns 404 (no existence leak), including
  private personal projects and me-scoped workspace reads.
- Draft/archived catalogue projects never leak; private projects never
  appear in catalogue/search/suggestions for others.
- Role is server-assigned only; reviewer promotion has no public API.
- Validation: Zod on every input; GitHub repo URL must be exactly
  `https://github.com/owner/repo(.git)`; other URLs via existing
  `isSafeExternalUrl` (blocks `javascript:` etc.); pagination bounded
  (limit ≤ 50 catalogue, ≤ 100 activity).
- Rate limits: search limiter on catalogue reads, sensitive limiter on
  writes, global limiter overall.
- Transactions: enroll + initial progress, submission + revision +
  activity, decision + evidence + enrollment + notification.
- No N+1 on catalogue/workspace (relation includes + capped fetch before
  recommendation sort — see completion report limitations).
