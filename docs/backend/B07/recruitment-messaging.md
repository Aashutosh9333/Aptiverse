# B07 Recruitment Messaging

`POST /api/v1/applications/:id/conversation` — one RECRUITMENT conversation
per application, referencing organizationId + applicationId + jobId.
Participants derive from candidate ownership + org membership + hiring-
team assignment; scope is re-checked on every read/write via B06
`requireOrgContext`/`requireApplicationAccess`. Viewer role cannot
message. Drafts never open (404, drafts are not org-visible). Terminal
statuses (WITHDRAWN/REJECTED/HIRED) freeze sending; history stays
readable; a new conversation cannot be opened for a closed application.
Cross-org access is 404. Internal notes, evaluations, feedback and audit
data are never message content, and messages never change pipeline
stages or hiring decisions (B05/B06 own those). Notifications are
content-free with deep links; audit metadata never contains bodies.
Entry points: P22 "Message hiring team", P25 "Message candidate".
