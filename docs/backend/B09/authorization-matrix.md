# Authorization Matrix

Roles (assignment rows, multiple allowed): CURRICULUM_ADMIN (all),
CURRICULUM_ARCHITECT (structure, lessons, assessments, resources, analytics,
import/export, generate), CONTENT_AUTHOR (lessons, assessments, resources,
generate), CONTENT_REVIEWER (read, review, analytics), CONTENT_PUBLISHER
(read, publish, analytics, export). Platform admin implicit all; only
platform admin grants/revokes CURRICULUM_ADMIN. Learner and B03 `reviewer`
roles grant nothing. Resource rules: draft write is owner/architect/admin;
reviewer cannot decide own submission or another assignee's review;
publisher cannot publish own authored lesson (admin break-glass audited);
stale draft revision blocks approval. Permissions are `curriculum.*`
strings checked per route + resource checks in handlers.
