import { Router } from "express";
import { authGuard, authorize } from "../middleware/auth.js";
import { doctorCache, performanceCache } from "../cache.js";

const router = Router();

router.get("/performance", authGuard, authorize("admin"), (_req, res) => {
  res.json({
    success: true,
    data: {
      doctorCache: doctorCache.getStats(),
      appointmentEventsProcessed: performanceCache.get("appointmentEventsProcessed") || 0,
    },
  });
});

export default router;
