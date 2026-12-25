import { Router } from "express";

// B18: the former 501 stubs for GET /api/v1/submissions/:id and
// POST /api/v1/submissions/:id/revisions were dead code — real handlers
// in modules/phase2/routes.ts are mounted earlier in app.ts and always
// won. Removed so the stub count reflects reachable behaviour only.
export const router = Router();
