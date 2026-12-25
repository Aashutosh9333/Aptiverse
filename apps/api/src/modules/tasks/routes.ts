import { Router } from "express";
export const router = Router();
router.patch("/api/v1/tasks/:id", (req,res) => { res.status(501).json({ success: false, error: "NOT_IMPLEMENTED", message: "Not implemented yet.", requestId: req.requestId }); });
router.post("/api/v1/tasks/:id/claims", (req,res) => { res.status(501).json({ success: false, error: "NOT_IMPLEMENTED", message: "Not implemented yet.", requestId: req.requestId }); });
router.post("/api/v1/tasks/:id/threads", (req,res) => { res.status(501).json({ success: false, error: "NOT_IMPLEMENTED", message: "Not implemented yet.", requestId: req.requestId }); });
