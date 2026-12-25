# Feature Flags

12 registry flags: community_threads, research_workspace, institutions,
career_tools, mock_interviews, ai_tutor (default off);
recruitment_pipeline_board, messaging, registration,
evidence_public_links, curriculum_studio, moderation_console (default
on). Deterministic SHA-256 rollout bucket; audience evaluation by
user/role/org; disabled wins; backend-enforced (registration and guest
mode gated server-side). Admin update requires registry key, version
check, MFA + recent auth, history + audit. Unregistered flags cannot be
created from the UI (honest message). AI flag off does not make AI
operational: AI usage is unavailable until B17.
