# B08 Authentication Security
Better Auth 1.7.31 owns hashing (scrypt default), tokens, OAuth state/PKCE,
email verification/change, password reset (1h, single-use, sessions revoked
on reset) and session storage. B08 adds thin audited wrappers + recent-auth
gate (session ≤15min freshAge OR current password via `verifyPassword`;
OAuth-only accounts re-login). Reset-request is enumeration-safe (identical
202). Email change activates only after verification; confirmation goes to
the old address when verified. Change-password revokes other sessions +
disconnects B07 sockets. Set-password exists for OAuth-only accounts and
conflicts when a password exists. Dev without an email provider logs links
labelled `[dev]` locally only; production without a provider never logs
codes/links and reports delivery unconfigured. Cookies: httpOnly, SameSite
lax, Secure in production (B00 config). No own crypto anywhere.
