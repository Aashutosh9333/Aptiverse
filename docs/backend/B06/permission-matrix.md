# B06 Permission Matrix

Implemented in `apps/api/src/modules/recruitment/core.ts`
(`PERMISSION_MATRIX`, `LIMITED_DEFINITIONS`), unit-tested cell-by-cell
(14 rows × 6 roles) and integration-tested per role. Frontend hiding is
convenience only; the backend enforces every action.

| Permission | Owner | Admin | Recruiter | Hiring Manager | Interviewer | Viewer |
|---|---:|---:|---:|---:|---:|---:|
| Manage organization (`org.manage`) | Y | Y | – | – | – | – |
| Transfer ownership (`org.transfer`) | Y | – | – | – | – | – |
| Manage members (`members.manage`) | Y | Y | – | – | – | – |
| Create jobs (`jobs.create`) | Y | Y | Y | – | – | – |
| Publish jobs (`jobs.publish`) | Y | Y | Y | – | – | – |
| Manage hiring team (`team.manage`) | Y | Y | Limited | Limited | – | – |
| Review candidates (`candidates.review`) | Y | Y | Y | Y* | Limited | Limited |
| Move pipeline (`pipeline.move`) | Y | Y | Y | Y* | – | – |
| Submit evaluations (`evaluations.submit`) | Y | Y | Y | Y* | Y* | – |
| Schedule interviews (`interviews.schedule`) | Y | Y | Y | Y* | – | – |
| Create offers (`offers.create`) | Y | Y | Y | Limited | – | – |
| Approve offers (`offers.approve`) | Y | Y | – | Y* | – | – |
| Confirm hiring (`hiring.confirm`) | Y | Y | Limited | Y* | – | – |
| View analytics (`analytics.view`) | Y | Y | Y | Y* | – | Limited |

\* Hiring-manager grants are job-scoped in enforcement: candidate-level
actions only for hiring-team jobs. Supporting permissions `jobs.edit`
(owner/admin/recruiter), `documents.view`, `notes.manage`, `export` follow
the same scoping (see Limited definitions).

## Limited, precisely

- **Recruiter team management:** only jobs they created or are active
  hiring-team members of; may add/remove interviewer/viewer/recruiter team
  members; never changes organization roles, never removes
  owner/admin/hiring-manager team members.
- **Hiring-manager team management:** hiring-team jobs only; add/remove
  interviewer/viewer only.
- **Hiring-manager candidate/pipeline/evaluation/interview/offer/hiring:**
  hiring-team jobs only. Offer approval additionally requires they did not
  create the offer. Analytics covers hiring-team jobs only. Documents and
  minimal-PII export: hiring-team jobs only.
- **Hiring-manager offer creation:** draft offers for hiring-team jobs;
  sending requires an approved offer and the same scope.
- **Recruiter confirm hiring:** only after the candidate accepted a sent
  offer, and only for jobs the recruiter created or is team member of.
- **Interviewer candidate review:** applications for hiring-team jobs,
  interviews they participate in, or applications assigned to them.
- **Interviewer documents:** only with hiring-team `canViewDocuments=true`
  or interview participation for that application.
- **Interviewer notes:** own notes on reviewable applications; team notes
  readable; private notes author-only for everyone.
- **Viewer candidate review:** read-only summary (name, stage, tags,
  submitted date) for hiring-team jobs; no contact details, documents,
  notes, evaluations, feedback or offers.
- **Viewer analytics:** aggregate counts for hiring-team jobs; no
  candidate-level rows, no compensation.

## Escalation / ownership rules

Admins cannot grant owner/admin or modify owner/admin members; only the
owner grants owner/admin. Last active owner is protected (cannot be
removed/demoted/suspended into zero owners). Ownership transfer is
owner-only to an active member; previous owner becomes admin unless
`keepOwnerRole=true`. Offer creator cannot approve their own offer, except
the audited sole-owner case (`selfApprovedSolo`) when no other active
owner/admin/hiring-manager approver exists.
