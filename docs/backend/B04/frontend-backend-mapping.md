# B04 Frontend–Backend Mapping — P18 Portfolio Editor / P19 Public Portfolio

Audit date: 24 Dec 2026. Baseline: B00–B03 complete with minor issues
(51 models, OpenAPI 105 paths/120 ops, unit 63 / integration 64 / e2e 20).

## P18 audit (route `/portfolio`, `features/portfolio/editor`)

| UI element | Baseline state | B04 backend |
|---|---|---|
| Whole draft (name/headline/summary/location/status/username/about) | Zustand store seeded from `data/portfolio.mock.ts` ("Alex Morgan"); no persistence | `GET/PATCH /api/v1/me/profile` + `GET /api/v1/me/portfolio` (TanStack Query; Zustand keeps UI state + local edit mirror only) |
| Username "✓ Available" | Hard-coded label; regex-only client check | `GET /profiles/handle-availability`, `PATCH /me/handle` (DB unique, reserved list, history redirect) |
| Upload/Remove Photo | `portfolioAssets.api.ts` sample messages | `POST /me/media/avatar` (raw upload, validated/stripped), `DELETE /me/media/:id` |
| Professional links (GitHub/LinkedIn/Website rows) | Draft strings, "Link row added (sample)" | Social-link CRUD `/me/social-links` (manual links, never OAuth-verified) |
| Skills chips + Add Skill dialog | String array in store; no verification concept | `/me/portfolio/skills` CRUD; every skill carries derived 3-level verification (1 Self-reported / 2 Learning-backed / 3 Verified evidence) |
| Featured Projects + Edit dialog + Import drawer | 4 mock projects, `backed` boolean invented in mock | `/me/portfolio/projects` CRUD + `/available` (own enrollments); verified only from accepted review evidence; external = self-reported |
| Engineering Evidence + Evidence Picker | Mock EVD ids merged with legacy mock-store evidence | `/me/portfolio/evidence` CRUD + `/available` (own `SkillEvidence`); revoked/private never public |
| Contributions section | 3 mock strings | `/me/portfolio/contributions` CRUD + `/available` (own submissions) |
| Experience/Education/Certifications + dialogs | String list items | `/me/experience`, `/me/education`, `/me/certifications` structured CRUD (reusable resume data) |
| Resume upload dialog | Sample action | `POST /me/media/resume` (PDF, private by default) |
| Contact section (email + allow-contact) | Draft fields; email shown in mock | Profile private fields; email public only with explicit `showContactEmail`; contact via `POST /public/profiles/:handle/contact` (no email exposure) |
| Section navigator eye toggles | Local `hidden` array | `PATCH /me/portfolio/sections` (visibility + order, transactional, optimistic concurrency) |
| Appearance drawer (accent) | Local draft field | `PATCH /me/portfolio` (template/accent) |
| Visibility drawer (Public/Shared link/Private) | Local draft field, "enforced by backend when published" (it was not) | Portfolio+profile visibility, server-enforced precedence (see privacy-model.md) |
| Publish/Unpublish/Share dialogs | Sample promises; `published` boolean in store | `POST /me/portfolio/publish|unpublish` (atomic snapshot + history), share = real `/p/:handle` URL |
| Autosave label | Timer only; nothing saved | Debounced real `PATCH` with saving/saved/error/conflict states |
| Live preview | Renders mock draft | Renders server draft DTO (`GET /me/portfolio/preview` shape = public DTO) |
| Overview metrics/completeness | Derived from mock arrays | Server aggregate counts + completeness from real rows |
| Reset Changes | Restores mock draft | Refetch server draft (discard local edits); published snapshot untouched |

Guest/signed-out: P18 requires auth — labelled sign-in state, no sample
draft (B00 rule: no silent mock fallback). 401 → sign-in state; other
errors → error state with retry.

## P19 audit (route `/p/[handle]`, `features/portfolio/public`)

| UI element | Baseline state | B04 backend |
|---|---|---|
| Page data | `SAMPLE_PORTFOLIO` for every handle | `GET /api/v1/public/profiles/:handle` explicit DTO, published snapshot only |
| private/unpublished/not-found states | Magic handles `"private"`, `"unpublished"`, `"not-found"` | Real API codes `PROFILE_PRIVATE` / `PROFILE_UNPUBLISHED` / `PROFILE_NOT_FOUND` (content never leaks; handles are a public namespace) |
| Hero/sidebar (focus, stack, member since, links) | Mock fields; ProfessionalLinksCard hard-coded labels, non-links | Snapshot profile + visible social links as real anchors |
| Metrics | Mock numbers | Computed from published snapshot + live eligibility (projects/evidence/contributions/skills counts) |
| Skills sidebar | Strings like "React · 3 evidence" invented | Claimed visible skills with derived verification level + real evidence count |
| Projects/evidence/contributions | Mock, incl. a revoked evidence card shown publicly | Snapshot items filtered live: revoked/private evidence and ineligible projects removed immediately |
| Experience/education/certifications | Mock; certifications empty in mock but section exists | Snapshot professional records (self-reported, labelled) |
| Resume card/dialog | Mock file name; download = sample message | Real resume media only when owner made it public; else card hidden |
| Contact dialog | "Message sent (sample)" | `POST /public/profiles/:handle/contact` → owner inbox row + notification, rate-limited |
| Share dialog | Sample URL | Real canonical URL + copy; interaction counted |
| Report dialog | Local message | `POST /public/profiles/:handle/report` → moderation queue row (B06 consumes) |
| Metadata/title | Client `document.title` from mock | Next `generateMetadata` (canonical/OG/Twitter/robots), JSON-LD Person, SSR initial data |
| View counting | None | `POST /public/profiles/:handle/view` daily aggregate, deduped, bot-filtered |

## Cross-cutting

- Search (P13): new `profile` type — only public + published + unrestricted
  profiles, matching published snapshot text only (never draft text).
- 3-level skill verification is one shared derivation used by editor,
  preview, public DTO, search tech chips and docs (skill-verification-model.md).
- B05 (jobs/applications) and B06 (hiring/moderation) boundaries:
  architecture.md §Boundaries. No employer access, no recruitment features.
- Mock files deleted: `editor/data/portfolio.mock.ts`,
  `public/data/public.mock.ts`. Constants that are UI vocabulary (section
  names, visibility/accent/status options) move to `editor/data/portfolio.constants.ts`.
