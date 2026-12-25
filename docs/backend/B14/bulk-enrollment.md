# Bulk Enrollment

## Principle: invitations only
Bulk enrollment creates **invitations only** — never user accounts, never default/temporary passwords, never pre-verified identities. Each row becomes a hashed, single-use, recipient-bound invitation (link-only; email unconfigured), identical in security properties to a single invitation.

## Endpoints
- `POST /institutions/:orgId/bulk-enrollment/preview` — parse + validate, return per-row results without writing.
- `POST /institutions/:orgId/bulk-enrollment/commit` — create invitations for valid rows; invalid rows are reported, not silently dropped.

Input is CSV text or JSON rows. CSV requires a header row including `email`; supported columns: `email,name,role,cohortCode,departmentCode,programCode` (only `email` mandatory per row; `name` is advisory). Quoted fields with commas/escaped quotes are supported; embedded newlines inside quotes are **not** (documented parser limit in `core.ts`).

## Validation (pure core + tenant checks)
- Email format/length; role must be a valid institution role (defaults to `STUDENT` when omitted).
- Duplicate `email|cohortCode` rows in one file are rejected per-row.
- Cohort/department/program codes are resolved **inside the caller's tenant only**; unknown codes are per-row errors.
- Existing-member and rank rules apply as for single invitations — bulk is not an escalation bypass.

## Error reporting
Every rejected row returns `{ line, email, code, message }` (e.g. `INVALID_EMAIL`, `INVALID_ROLE`, `DUPLICATE_ROW`, `CSV_HEADER`, `CSV_EMPTY`) so an administrator can fix and re-submit only the failures. Preview-before-commit is the intended workflow; commit does not require a prior preview call, but the UI should always offer it.
