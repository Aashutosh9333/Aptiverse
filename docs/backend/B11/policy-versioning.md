# Policy Versioning

Draft → submit-review → publish. Publishing requires the explicit
`admin.policies.publish` permission plus MFA and recent authentication,
an explicit effective date, and is audited in a transaction.
Publication and effectiveness are separate: a future-effective version
is scheduled and does not silently replace the current version; the
public page shows current + upcoming + history. Published versions are
immutable (DB trigger); supersession is status-only. Material changes
notify users via B07 (deduped, preference-gated; email only counted
when the provider confirms).
