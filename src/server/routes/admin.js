import { Router } from "express";
import mongoose from "mongoose";
import { authGuard, authorize } from "../middleware/auth.js";
import { doctorCache, performanceCache } from "../cache.js";
import Doctor from "../models/Doctor.js";
import DoctorApplication from "../models/DoctorApplication.js";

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

router.get("/doctor-applications", authGuard, authorize("admin"), async (req, res, next) => {
  try {
    const applications = await DoctorApplication.find({ status: req.query.status || "pending" })
      .select("-documents.data")
      .populate("userId", "name email phone")
      .sort({ createdAt: 1 })
      .lean();
    return res.json({ success: true, data: applications });
  } catch (error) {
    return next(error);
  }
});

router.get(
  "/doctor-applications/:applicationId/documents/:documentId",
  authGuard,
  authorize("admin"),
  async (req, res, next) => {
    if (
      !mongoose.isValidObjectId(req.params.applicationId) ||
      !mongoose.isValidObjectId(req.params.documentId)
    ) {
      return res.status(400).json({ success: false, message: "Invalid application or document id." });
    }

    try {
      const application = await DoctorApplication.findById(req.params.applicationId)
        .select("+documents.data");
      if (!application) {
        return res.status(404).json({ success: false, message: "Doctor application not found." });
      }
      const document = application.documents.id(req.params.documentId);
      if (!document) {
        return res.status(404).json({ success: false, message: "Application document not found." });
      }
      res.set({
        "Content-Type": document.mimeType,
        "Content-Length": document.size,
        "Content-Disposition": `attachment; filename="${document.originalName}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      });
      return res.send(document.data);
    } catch (error) {
      return next(error);
    }
  },
);

router.patch("/doctor-applications/:applicationId", authGuard, authorize("admin"), async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.applicationId)) {
    return res.status(400).json({ success: false, message: "Invalid application id." });
  }
  const { status, reviewNote = "" } = req.body;
  if (!["approved", "rejected"].includes(status)) {
    return res.status(400).json({ success: false, message: "Review status must be approved or rejected." });
  }
  if (typeof reviewNote !== "string" || reviewNote.length > 500) {
    return res.status(400).json({ success: false, message: "Review note must be 500 characters or fewer." });
  }

  try {
    const application = await DoctorApplication.findOneAndUpdate(
      { _id: req.params.applicationId, status: "pending" },
      { $set: { status, reviewNote: reviewNote.trim(), reviewedAt: new Date() } },
      { new: true, runValidators: true },
    ).select("-documents.data");
    if (!application) {
      return res.status(404).json({ success: false, message: "Pending doctor application not found." });
    }

    const doctor = await Doctor.findOneAndUpdate(
      { userId: application.userId },
      { $set: { isAvailable: status === "approved" } },
      { new: true },
    );
    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor profile not found for this application." });
    }
    doctorCache.del("availableDoctors");
    return res.json({ success: true, data: application });
  } catch (error) {
    return next(error);
  }
});

export default router;
