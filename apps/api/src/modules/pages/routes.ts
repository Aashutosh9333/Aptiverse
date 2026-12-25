import { Router } from "express";
export const router = Router();
router.get("/api/v1/pages/:id", (req,res) => { res.status(501).json({ success: false, error: "NOT_IMPLEMENTED", message: "Not implemented yet.", requestId: req.requestId }); });
router.get("/api/v1/pages/:id/versions", (req,res) => { res.status(501).json({ success: false, error: "NOT_IMPLEMENTED", message: "Not implemented yet.", requestId: req.requestId }); });
router.patch("/api/v1/pages/:id", (req,res) => { res.status(501).json({ success: false, error: "NOT_IMPLEMENTED", message: "Not implemented yet.", requestId: req.requestId }); });
router.post("/api/v1/pages/:id/restore", (req,res) => { res.status(501).json({ success: false, error: "NOT_IMPLEMENTED", message: "Not implemented yet.", requestId: req.requestId }); });
