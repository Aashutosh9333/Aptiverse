# B11 Testing Report

Final solo verification (24 Dec 2026): unit 163/163 (151 + 12 B11),
integration 198/198 (172 + 26 B11, real PostgreSQL), e2e 66/66
(59 + 7 B11), ESLint clean, API tsc build clean, web typecheck +
Next build clean (43 routes incl. /info/[slug]), Prisma validate OK,
OpenAPI YAML parses (539 unique paths, 646 operations).
Suites: unit `tests/unit/b11-help.test.ts` (matrix/Limited/Authorized,
lifecycle, safe content, attachment sniffing, guest tokens, cookies);
integration `tests/integration/b11-help.test.ts` (real PostgreSQL:
public DTOs, draft invisibility, authorized grants 403→success,
future-effective policies, acceptance idempotency, ticket privacy,
moderator scope, claim rules, escalation without enforcement,
attachments, incidents, analytics tiers, DB immutability triggers);
e2e `tests/e2e/b11-help.spec.ts` (P32 guest/signed-in flows, FAQ
accordion, status/policy honesty, guest ticket, not-found, mobile
overflow, P30 workspace). Regression: full unit/integration/e2e,
typecheck, lint, builds, 40-route preservation via existing suites.

OpenAPI recount: baseline file had 481 path lines but 479 unique paths
(two pre-existing duplicate notification paths) — matching the stated
479 baseline. After B11: 539 unique paths (+60 net: 65 B11 paths,
5 B10 support paths replaced), 646 operations.
