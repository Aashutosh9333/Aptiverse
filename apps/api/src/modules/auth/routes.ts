import { Router } from "express";
import { toNodeHandler } from "better-auth/node";
import { authConfigured, getAuth } from "../../lib/auth.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { UnavailableError } from "../../shared/errors.js";

export const router = Router();

// All Better Auth endpoints (anonymous, social, email-otp, session, sign-out)
// are served by the library handler under /api/auth/*. The strict auth rate
// limiter is mounted in app.ts before this router.
router.all(
  "/api/auth/*splat",
  asyncHandler(async (req, res) => {
    if (!authConfigured) {
      throw new UnavailableError(
        "AUTH_NOT_CONFIGURED",
        "Set DATABASE_URL and BETTER_AUTH_SECRET, run pnpm db:generate, then restart.",
      );
    }
    const auth = await getAuth();
    await toNodeHandler(auth)(req, res);
  }),
);
