import { Router } from "express";
import { requireAuth } from "../../middleware/auth.js";
import { UnavailableError } from "../../shared/errors.js";

// B17 (Centralized AI Engine) is skipped by founder decision — AI lands in
// a later version. These endpoints therefore return an honest, labelled
// 503 AI_UNAVAILABLE (not a bare 501, and never fabricated AI output).
// Auth is required so the surface cannot be probed anonymously and so a
// future provider inherits an authenticated, rate-limited boundary.
// Simulations elsewhere in the UI must stay labelled as simulations.
export const router = Router();

const aiUnavailable = (): never => {
  throw new UnavailableError(
    "AI_UNAVAILABLE",
    "AI is unavailable (B17 skipped for now, next version). No AI-generated feedback is produced.",
  );
};

router.post("/api/v1/ai/answers", requireAuth, aiUnavailable);
router.post("/api/v1/ai/answers/:id/feedback", requireAuth, aiUnavailable);
