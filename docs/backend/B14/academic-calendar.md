# Academic Calendar

## Model
`AcademicEvent` covers institution- and cohort-scoped events. The cohort calendar is a merged read model: explicit events + assignment deadlines + attendance sessions, so students see one timeline instead of three.

## Endpoints
- `GET /cohorts/:cohortId/calendar` — merged events/deadlines/sessions for the cohort.
- `GET /cohorts/:cohortId/calendar.ics` — ICS export (pure `buildIcs` in `core.ts`: UTC timestamps, CRLF, escaped text, `STATUS:CANCELLED` for cancelled events, stable `UID`s) for import into external calendar apps.
- CRUD `/cohorts/:cohortId/events` (writes: `institution.calendar.manage`).
- `GET/POST /institutions/:orgId/events` — institution-level events.

Reads require `institution.calendar.read` in scope; students read their own cohorts' calendars. Calendar data is tenant-private: another institution's events are 404, and cohort calendars are not public feeds (the ICS export is an authenticated download, not a public subscription URL — it must not be shared as one).

## Limits
No recurring-event expansion engine beyond stored events, no external calendar sync (Google/Outlook two-way), no timezone database beyond UTC storage + client rendering. Deadlines/sessions in the merged view are derived at read time from assignments/sessions, so moving a due date moves the calendar entry — there is no second copy to drift.
