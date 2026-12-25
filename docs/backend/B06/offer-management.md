# B06 Offer Management

States: draft → pending_approval → approved → sent →
accepted/declined/withdrawn/expired. One active
(draft/pending_approval/approved/sent) offer per application (partial
unique index). Draft offers are invisible to the candidate; interviewer/
viewer cannot see offers at all.

Creator cannot approve their own offer (sole-owner exception audited as
`selfApprovedSolo`). Send/withdraw require explicit confirmation. Sent
revisions are immutable: editing an approved/sent offer creates a new
revision, returns to draft, and requires re-approval/re-send. Lazy expiry
on read/action (audited + candidate notified). Send moves the pipeline to
Offer; withdrawing a sent offer moves back toward HR Interview.

Candidate DTO hides creator/approver IDs and internal revision detail.
**Acceptance is not hiring and not an e-signature.** Confirm-hiring is a
separate explicit action requiring an accepted offer, with vacancy check
(owner/admin-only override). Information requests round-trip through P22
without exposing internal notes.
