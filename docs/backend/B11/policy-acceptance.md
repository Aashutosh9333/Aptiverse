# Policy Acceptance

Explicit, authenticated acceptance of the exact version
(`explicit: true` required; reading never counts). Idempotent per
user+version; historical acceptances preserved append-only (DB
trigger). Kinds distinguished: contractual, privacy_notice, optional,
none — optional/none cannot be "accepted" through this flow, and cookie
choices are separate. Privacy acceptance is not blanket consent and
does not waive privacy, recovery or appeal rights. Outstanding required
versions are listed for the signed-in user. Masked IP + truncated user
agent recorded. No preselected or automatic consent anywhere.
