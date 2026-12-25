import { Router } from "express";
export const router = Router();
router.get("/api/v1/home", (req,res) => { res.status(501).json({ success: false, error: "NOT_IMPLEMENTED", message: "Not implemented yet.", requestId: req.requestId }); });
