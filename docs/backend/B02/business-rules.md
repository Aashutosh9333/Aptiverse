# B02 Business Rules

## Progress & milestones
- Server progress = completed **required** tasks / total required tasks.
- Milestone complete only when all its required tasks complete; optional
  and personal/custom tasks never block and are excluded from progress.
- Current milestone = first incomplete required milestone.
- Progress, submission status, review state, verified flag and evidence id
  are reported distinctly; **100% progress is not verified evidence**
  (explicit note in API + UI).

## Readiness (8 server checks, submission gate)
1. Requirements documented 2. GitHub repository connected
3. Architecture documented 4. All mandatory milestones/required tasks done
5. ≥1 test case and all test cases passed 6. README URL
7. Deployment/alternative URL 8. Final summary ≥10 chars.
Eligibility evaluated against candidate revision URLs/summary; ineligible
→ 422 `NOT_ELIGIBLE` with `details.missing` keys.

## Enrollment lifecycle
- Client transitions: active ↔ paused, active/paused → archived,
  archived → active. Completed/verified only server-side on review
  acceptance.
- Duplicate enroll returns existing enrollment; paused/archived reactivates
  preserving progress; unique constraint is the race backstop.
- Progress locked while submission `submitted`/`under-review`/`accepted`
  and after verification; `changes-requested` unlocks.

## Submission / review / evidence
- Shared workflow only (adapter boundary for B03); no simulated review.
- Revisions immutable append, next `n`, only from claimed/changes-requested.
- Reviewer role gate, self-review ban, 10/10 criteria for acceptance,
  feedback required for changes-requested/rejected (existing rules).
- Acceptance is transactional: evidence exactly once (unique
  `submissionId`), enrollment completed + `verifiedAt` guarded, activity +
  notification. Changes-requested/rejected reactivates enrollment.
- Verified project rejects new revisions (409 `PROJECT_VERIFIED`).

## Recommendations & coach (deterministic, no AI)
- Score: technology overlap with enrolled/saved projects, featured, level
  fit; enrolled/completed heavily penalised. Every score carries reasons.
- Coach: rule-based over real state, labelled
  "Rule-based coach (simulation — not AI)".

## Honesty rules
- Recorded project time: explicitly unavailable; estimated hours shown.
- Repository stats: explicitly unavailable (no GitHub integration); only
  saved URL/branch stored — no fabricated commits/branches/PRs/sync.
- Guest saved projects are device-local and labelled; guest workspace is a
  zero-progress preview, labelled. No silent sample data for anyone.
- Achievements (`first_project`, `first_project_submission`) are
  deterministic milestones, never evidence.
