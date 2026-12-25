import { Router } from "express";
export const router = Router();
router.delete("/api/v1/claims/:id", (req,res) => { res.status(501).json({ success: false, error: "NOT_IMPLEMENTED", message: "Not implemented yet.", requestId: req.requestId }); });
router.post("/api/v1/claims/:id/submissions", (req,res) => { res.status(501).json({ success: false, error: "NOT_IMPLEMENTED", message: "Not implemented yet.", requestId: req.requestId }); });
