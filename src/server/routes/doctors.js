import { Router } from "express";
import mongoose from "mongoose";
import Doctor from "../models/Doctor.js";
import { authGuard, authorize } from "../middleware/auth.js";
import { doctorCache } from "../cache.js";

const router = Router();
const DOCTORS_CACHE_KEY = "doctors:all";

router.get("/", async (_req, res, next) => {
  try {
    const cachedDoctors = doctorCache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors !== undefined) {
      res.set("X-Cache", "HIT");
      return res.json({ success: true, data: cachedDoctors });
    }
    const doctors = await Doctor.find({ isAvailable: true })
      .select("name specialization consultationFee isAvailable")
      .sort({ name: 1 })
      .lean();
    doctorCache.set(DOCTORS_CACHE_KEY, doctors, 60);
    res.set("X-Cache", "MISS");
    return res.json({ success: true, data: doctors });
  } catch (error) {
    return next(error);
  }
});

router.patch("/:id", authGuard, authorize("doctor"), async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid doctor id." });
  }
  if (typeof req.body.isAvailable !== "boolean") {
    return res.status(400).json({ success: false, message: "isAvailable must be a boolean." });
  }

  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: "Doctor not found." });
    if (String(doctor.userId) !== req.user.id) {
      return res.status(403).json({ success: false, message: "You can only update your own doctor profile." });
    }

    doctor.isAvailable = req.body.isAvailable;
    await doctor.save();
    doctorCache.del(DOCTORS_CACHE_KEY);
    return res.json({ success: true, data: doctor });
  } catch (error) {
    return next(error);
  }
});

export default router;
