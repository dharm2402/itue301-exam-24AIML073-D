import { Router } from "express";
import mongoose from "mongoose";
import { authGuard, authorize } from "../middleware/auth.js";
import { doctorCache, performanceCache } from "../cache.js";
import Doctor from "../models/Doctor.js";
import { decryptDocument } from "../documentEncryption.js";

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

router.get("/doctor-applications", authGuard, authorize("admin"), async (_req, res, next) => {
  try {
    const applications = await Doctor.find({ applicationStatus: "pending" })
      .select("-documents.encryptedData")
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
      const application = await Doctor.findById(req.params.applicationId)
        .select("+documents.encryptedData");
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
      return res.send(decryptDocument(document));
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
    const application = await Doctor.findOne({
      _id: req.params.applicationId,
      applicationStatus: "pending",
    });
    if (!application) {
      return res.status(404).json({ success: false, message: "Pending doctor application not found." });
    }
    application.applicationStatus = status;
    application.reviewNote = reviewNote.trim();
    application.reviewedAt = new Date();
    application.isAvailable = status === "approved";
    await application.save();
    doctorCache.del("doctors:all");
    return res.json({
      success: true,
      data: {
        id: application.id,
        userId: application.userId,
        applicationStatus: application.applicationStatus,
        reviewNote: application.reviewNote,
        reviewedAt: application.reviewedAt,
      },
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
