# Public Status

Services: web, learning, auth, projects, recruitment, messaging.
States derive from actual B10 health probes plus published
`ServiceIncident` overrides; `lastCheckedAt` shown; basis stated
explicitly — no uptime percentage is claimed. Draft incidents are
invisible publicly. Public DTOs contain no DB/host/stack/credential or
internal data; internal B10 `SecurityIncident` records are never
exposed. Incident lifecycle: investigating/identified/monitoring/
resolved, maintenance scheduled/in-progress/completed, with public
updates. Publishing requires `admin.status.write`.
