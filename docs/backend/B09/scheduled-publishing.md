# Scheduled Publishing

Schedule stores entity + optional lesson version + UTC instant + IANA
timezone label; future-only, publisher permission, cancel while scheduled.
There is NO background worker yet: due rows publish only when an operator
calls `POST /curriculum/schedule/process-due`, which claims each row
idempotently (status flip) and records published/failed with reason.
Retries are safe; a second process run skips claimed rows. UI/docs label
this; automatic scheduled publishing is not claimed operational.
