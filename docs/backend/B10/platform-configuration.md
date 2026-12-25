# Platform Configuration

21 typed keys: platform.siteName, platform.supportEmail,
registration.open, registration.guestMode,
registration.requireEmailVerification, platform.languages,
platform.defaultPageSize, resources.reviewRequired,
curriculum.lessonReviewRequired, reviews.slaHours,
contribution.maxActiveClaims, hiring.employerVerificationRequired,
hiring.jobPostingApproval, moderation.reportEscalationThreshold,
notifications.announcementsEnabled, uploads.maxBytes,
security.requireMfaForAdmins, security.sessionTimeoutHours,
maintenance.enabled, maintenance.message, platform.metadata.
Unknown/secret-shaped keys rejected; secrets stay in env, never DB/UI.
Sensitive writes need config-write + MFA + recent auth; limited writes
need recent auth. History + audit per key; cached values (~10s) with
in-process invalidation; cached defaults fail safe on DB error.
Maintenance mode blocks non-admin mutations while admin/auth/health/
appeals stay available. Public config exposes only the public subset.
