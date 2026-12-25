import { Router } from "express";
export const router = Router();
router.post("/api/v1/integrations/github/webhook", (req,res) => { res.status(501).json({ success: false, error: "NOT_IMPLEMENTED", message: "Not implemented yet.", requestId: req.requestId }); });
