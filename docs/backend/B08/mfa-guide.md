# B08 MFA Guide (TOTP)
Official Better Auth `two-factor` plugin: issuer APTIVERSE,
`skipVerificationOnEnable:false` (not active until a 6-digit code verifies),
`allowPasswordless:false`, account lockout 10 attempts/15min, challenge
cookie 10min. Enrolment: password → totpURI + backup codes shown once →
QR rendered client-side (`qrcode.react`) + manual key → verify → enabled.
Login then returns `twoFactorRedirect` and requires
`/api/auth/two-factor/verify-totp` or `verify-backup-code` (single-use).
Regenerate/disable require the password; old codes die on regeneration.
Secrets/backup codes are never logged, stored by B08, or sent anywhere
except the one-time enrolment response to the owner. Passkeys/phone MFA
are unavailable and labelled as such.
