import { Router } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import DoctorApplication from "../models/DoctorApplication.js";
import { authGuard } from "../middleware/auth.js";
import { uploadDoctorDocuments, verifyDoctorDocumentSignatures } from "../middleware/doctorUpload.js";

const router = Router();

function createToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" },
  );
}

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body || {};
    const user = await User.create({ name, email, password, phone, role: "patient" });
    return res.status(201).json({
      success: true,
      data: { user, role: user.role, token: createToken(user) },
    });
  } catch (error) {
    return next(error);
  }
});

router.post(
  "/doctor-register",
  uploadDoctorDocuments,
  verifyDoctorDocumentSignatures,
  async (req, res, next) => {
    let user;
    let doctor;
    try {
      const {
        name,
        email,
        password,
        phone,
        licenseNumber,
        qualifications,
        specialization,
        consultationFee,
        legalConsent,
      } = req.body;

      if (legalConsent !== "true") {
        return res.status(400).json({
          success: false,
          message: "You must accept the legal declaration before submitting your application.",
        });
      }

      user = await User.create({ name, email, password, phone, role: "doctor" });
      doctor = await Doctor.create({
        userId: user.id,
        name,
        specialization,
        consultationFee: Number(consultationFee),
        isAvailable: false,
      });
      const application = await DoctorApplication.create({
        userId: user.id,
        licenseNumber,
        qualifications,
        specialization,
        consultationFee: Number(consultationFee),
        legalConsent: true,
        consentedAt: new Date(),
        documents: req.doctorDocuments,
        status: "pending",
      });

      return res.status(201).json({
        success: true,
        message: "Application received. Sign-in will be available after document verification.",
        data: {
          applicationId: application.id,
          status: application.status,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
          },
        },
      });
    } catch (error) {
      try {
        if (doctor) await Doctor.findByIdAndDelete(doctor.id);
        if (user) await User.findByIdAndDelete(user.id);
      } catch (cleanupError) {
        console.error("[doctor-registration-cleanup]", cleanupError.message);
      }
      return next(error);
    }
  },
);

router.post("/login", async (req, res, next) => {
  try {
    const email = String(req.body?.email || "").toLowerCase().trim();
    const user = await User.findOne({ email }).select("+password");
    const passwordMatches = user && await user.comparePassword(String(req.body?.password || ""));
    if (!passwordMatches) {
      return res.status(401).json({ success: false, message: "Email or password is incorrect." });
    }
    if (user.role === "doctor") {
      const application = await DoctorApplication.findOne({ userId: user.id }).select("status");
      if (application && application.status !== "approved") {
        const message = application.status === "rejected"
          ? "Your doctor application was not approved. Contact the clinic for next steps."
          : "Your doctor application is awaiting document verification.";
        return res.status(403).json({ success: false, message, applicationStatus: application.status });
      }
    }
    return res.json({
      success: true,
      data: { user, role: user.role, token: createToken(user) },
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", authGuard, (req, res) => {
  res.json({ success: true, data: { user: req.user, role: req.user.role } });
});

export default router;
