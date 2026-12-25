# Feed Ranking

Tabs latest/trending/popular/following/unanswered/recommended/saved. Deterministic: latest=lastActivityAt desc; popular=score desc; trending=recent activity+score (no decay yet, documented limit); recommended=followed tags/developers+recency; tie-break id. Blocked authors excluded for blocker; drafts/removed/restricted excluded publicly. Offset cursor pagination.
