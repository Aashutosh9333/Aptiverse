# Organization Model

One employer entity for B05/B06; B14 institutions add policy on top.
Roles: owner (all + member role changes), admin (org edit, members,
verification request, jobs), recruiter (jobs, application transitions,
interviews), viewer (read org jobs). Last-owner guard. Non-members get
404 for management surfaces; insufficient role 403. Public company DTO
(`GET /companies/:slug` + `/jobs`) is an allowlist: no members, no
private fields, eligible jobs only. Verification:
unverified→pending (org request)→verified/rejected (platform admin
only); never a user-settable badge. Suspended orgs are not public.
Demo orgs `isDemo=true`, labelled fictional in every DTO/UI.
