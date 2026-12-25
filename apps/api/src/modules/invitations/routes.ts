import { Router } from "express";
export const router = Router();
router.patch("/api/v1/invitations/:id", (req,res) => { res.status(501).json({ success: false, error: "NOT_IMPLEMENTED", message: "Not implemented yet.", requestId: req.requestId }); });
