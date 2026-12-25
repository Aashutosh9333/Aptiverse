# B08 Connected Accounts
Google/GitHub via official Better Auth OAuth (state/PKCE server-side).
Linking is explicit-only from Settings while authenticated:
`disableImplicitLinking:true`, `allowDifferentEmails:false`,
`trustedProviders:[]`, `allowUnlinkingAll:false` — no silent merge/takeover
path, last sign-in method cannot be removed, unlink needs a fresh session.
View shows configured/connected/scopes/connectedAt; OAuth tokens are never
serialized. Unconfigured providers and LinkedIn are labelled unavailable
with the env needed (provider-configuration.md). Connect uses official
`/api/auth/link-social`.
