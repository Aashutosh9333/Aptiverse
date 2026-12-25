# B06 Interview Management

Kinds: screening, technical, hr, panel, assessment_review, final. Modes:
video, phone, on-site. Scheduling requires a shortlisted/interview-stage
candidate, future UTC time, valid IANA timezone, duration bounds, safe
http(s) meeting URL (recruiter-supplied — no generated links, no external
calendar integration claimed), and active-member participants.

Conflict detection covers candidate + participants; overlapping schedule
requires explicit `confirmConflict=true`. Scheduling syncs pipeline stage
and candidate status and notifies candidate/participants without internal
content. Reschedule/cancel/complete/no-show write `InterviewHistory`;
completing an interview does **not** auto-advance the candidate.

Feedback: draft private to author, submitted immutable, one per
interview+author; rating/recommendation/strengths/concerns/notes; team
notified without content; candidate never sees feedback; feedback never
auto-decides an outcome or changes evidence.
