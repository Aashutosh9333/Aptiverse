# B12 Community Reputation (user-confirmed exact rules)

Four indicators stay separate and are never merged:
- Learning progress = B01
- Verified skill evidence = B03
- Professional portfolio = B04
- Community reputation = B12 (this ledger)

Reputation never affects verified skill indicators.

| Event | Points |
|---|---|
| Upvote received | +2 |
| Downvote received | -1 |
| Accepted by another | +10 |
| Upvote removed | -2 |
| Downvote removed | +1 |
| Accepted removed | -10 |
| Create discussion | 0 |
| Submit answer | 0 |
| Self-voting | not allowed (403 SELF_VOTE) |

Worked example: 25 upvotes, 3 downvotes, 5 accepted
= 25×2 − 3×1 + 5×10 = **97** (unit-tested).

Implementation: append-only `CommunityReputationEvent` ledger (DB trigger
blocks update/delete), `sourceKey` unique per logical occurrence
(vote id + version + transition; accepted history id), so retries and
replays can never double-credit. Vote flips apply the exact delta
(up→down = −3, down→up = +3). Replacing an accepted answer reverses the
previous +10 before granting the new one. Moderator removal of a thread/
post that holds the accepted answer clears the pointer with the −10
reversal. Self-acceptance earns 0. Creating/answering writes no event.
Reputation is always the ledger sum — there is no stored balance to drift.
