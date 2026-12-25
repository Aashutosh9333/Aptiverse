# B18 Phase 13 — AI Infrastructure Boundary (B17 skipped)

## Decision (unchanged)

**B17 Centralized AI Engine is SKIPPED by founder decision; AI lands in a
later version.** Part 1 built no AI features, added no provider, no keys,
no prompts, no embeddings/vector store. This phase only audits and
tightens the boundary so nothing pretends to be AI.

## Boundary audit (grep + code read)

- API: `POST /api/v1/ai/answers` and `POST /api/v1/ai/answers/:id/feedback`
  were bare unauthenticated 501s. **Now:** authenticated, labelled
  `503 AI_UNAVAILABLE` ("B17 skipped for now, next version. No
  AI-generated feedback is produced.") in the standard error envelope.
- Practice: `GET /practice/ai/status` returns `available:false` with the
  B17-skip label; creating a session with `deliveryMode:"AI"` throws
  `503 AI_UNAVAILABLE`. Voice status likewise honest-unavailable.
- Curriculum AI generation (B09) is labelled template simulation.
- Web: 88 simulation references, 16 AI-unavailable references. Spot-checked
  surfaces label themselves: "AI Career Coach (simulation)",
  "Simulated coach reply: …", "AI coach is not connected yet — this is a
  simulation", demo/sample badges, "Simulated rubric — not a hiring
  prediction", voice recorder labelled simulation, demo execution results
  labelled illustrative. No surface found claiming real AI output.
- No AI provider keys in env schema or examples; research provider keys
  (Crossref/OpenAlex/Semantic Scholar) are server-only and unrelated.
- Admin AI usage reporting is unavailable-until-B17 (B10), not fabricated.

## Rules until B17 is explicitly reopened

1. Every simulation/demo/sample surface keeps its label in UI **and** in
   exported files (feedback/resume exports already label sample data).
2. AI endpoints stay 503 `AI_UNAVAILABLE`; do not wire a provider, key, or
   "temporary" model call inside another module.
3. No AI-generated feedback, scores, transcripts, or recommendations may
   be presented as real; deterministic/rubric/human evaluation must name
   its evaluator (B16 already does).
4. When B17 reopens, it needs its own brief: provider + cost ceiling,
   data-sharing/privacy terms (what user content leaves the platform),
   prompt-injection and output-safety design, rate/cost quotas, audit
   logging, and evaluation before any learner-facing claim.

## Open

- Full P01–P40 simulation-label sweep needs the running app (parts 2–3);
  part 1 evidence is static grep + spot checks, stated as such.
- `docs/backend/B16/ai-boundary.md` and B09 AI-generator docs remain the
  per-module records; this file is the B18 consolidation.
