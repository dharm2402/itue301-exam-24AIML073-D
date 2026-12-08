import { Router } from "express";
import Doctor from "../models/Doctor.js";
import User from "../models/User.js";
import { authGuard, authorize } from "../middleware/auth.js";
import { doctorCache } from "../cache.js";

const router = Router();

router.get("/", async (_req, res, next) => {
  try {
    const cachedDoctors = doctorCache.get("availableDoctors");
    if (cachedDoctors) {
      return res.json({ data: cachedDoctors, cache: "HIT" });
    }
    const doctors = await Doctor.find({ isAvailable: true })
      .select("name specialization consultationFee isAvailable")
      .sort({ name: 1 })
      .lean();
    doctorCache.set("availableDoctors", doctors);
    return res.json({ data: doctors, cache: "MISS" });
  } catch (error) {
    return next(error);
  }
});

router.post("/", authGuard, authorize("admin"), async (req, res, next) => {
  let createdUser;
  try {
    const { name, email, password, phone, specialization, consultationFee } = req.body;
    createdUser = await User.create({ name, email, password, phone, role: "doctor" });
    const doctor = await Doctor.create({
      userId: createdUser.id,
      name,
      specialization,
      consultationFee,
      isAvailable: true,
    });
    doctorCache.del("availableDoctors");
    return res.status(201).json({ data: doctor });
  } catch (error) {
    if (createdUser) {
      try {
        await User.findByIdAndDelete(createdUser.id);
      } catch (cleanupError) {
        console.error("Could not remove incomplete doctor account:", cleanupError);
      }
    }
    return next(error);
  }
});

router.patch("/:id", authGuard, authorize("admin"), async (req, res, next) => {
  try {
    const allowedFields = ["name", "specialization", "consultationFee", "isAvailable"];
    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([field]) => allowedFields.includes(field)),
    );
    const doctor = await Doctor.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });
    if (!doctor) return res.status(404).json({ message: "Doctor not found." });
    doctorCache.del("availableDoctors");
    return res.json({ data: doctor });
  } catch (error) {
    return next(error);
  }
});

export default router;
