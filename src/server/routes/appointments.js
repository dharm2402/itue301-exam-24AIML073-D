import { randomInt } from "node:crypto";
import { Router } from "express";
import mongoose from "mongoose";
import Appointment, { APPOINTMENT_STATUSES } from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";
import { authGuard, authorize } from "../middleware/auth.js";
import { validateAppointment } from "../middleware/validateAppointment.js";
import { appointmentEvents } from "../../../events/appointmentEvents.js";

const router = Router();
const SLOT_CONFLICT_MESSAGE =
  "This doctor is not free at that date and time. Please choose another time for your appointment.";

router.post("/", validateAppointment, authGuard, authorize("patient"), async (req, res, next) => {
  try {
    const { doctorId, date, timeSlot, visitType } = req.validatedAppointment;

    const doctor = await Doctor.findOne({ _id: doctorId, isAvailable: true });
    if (!doctor) return res.status(400).json({ success: false, message: "Doctor does not exist or is unavailable." });
    const existingBooking = await Appointment.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: "cancelled" },
    }).select("_id");
    if (existingBooking) {
      return res.status(409).json({ success: false, message: SLOT_CONFLICT_MESSAGE });
    }

    const fee = visitType === "video"
      ? Math.round(doctor.consultationFee * 0.8)
      : doctor.consultationFee;
    const appointment = await Appointment.create({
      appointmentNo: `MS${Date.now()}${randomInt(100000, 1000000)}`,
      patientId: req.user.id,
      doctorId: doctor.id,
      date,
      timeSlot,
      visitType,
      fee,
      status: "booked",
    });
    const populated = await appointment.populate("doctorId", "name specialization");
    appointmentEvents.emit("appointment-booked", {
      appointmentNo: appointment.appointmentNo,
      doctorName: populated.doctorId.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });
    return res.status(201).json({ success: true, data: populated });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.doctorId) {
      return res.status(409).json({ success: false, message: SLOT_CONFLICT_MESSAGE });
    }
    return next(error);
  }
});

router.get("/my", authGuard, authorize("patient"), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate("doctorId", "name specialization")
      .sort({ date: -1 });
    return res.json({ success: true, data: appointments });
  } catch (error) {
    return next(error);
  }
});

router.patch("/:id/cancel", authGuard, authorize("patient"), async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid appointment id." });
  }

  try {
    const existing = await Appointment.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Appointment not found." });
    }
    if (String(existing.patientId) !== req.user.id) {
      return res.status(403).json({ success: false, message: "You can only cancel your own appointment." });
    }
    if (existing.status !== "booked") {
      return res.status(400).json({ success: false, message: "Only booked appointments can be cancelled." });
    }

    const appointment = await Appointment.findOneAndUpdate(
      { _id: req.params.id, patientId: req.user.id, status: "booked" },
      { $set: { status: "cancelled" } },
      { new: true, runValidators: true },
    ).populate("doctorId", "name specialization");
    if (!appointment) {
      return res.status(400).json({ success: false, message: "Appointment is no longer booked and cannot be cancelled." });
    }
    return res.json({ success: true, data: appointment });
  } catch (error) {
    return next(error);
  }
});

router.get("/doctor", authGuard, authorize("doctor"), async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) return res.status(404).json({ success: false, message: "Doctor profile is not configured." });
    const appointments = await Appointment.find({ doctorId: doctor.id })
      .populate("patientId", "name phone")
      .sort({ date: 1, timeSlot: 1 });
    return res.json({ success: true, data: appointments });
  } catch (error) {
    return next(error);
  }
});

router.patch("/:id/status", authGuard, authorize("doctor"), async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid appointment id." });
  }

  try {
    const { status } = req.body;
    if (!APPOINTMENT_STATUSES.includes(status) || status === "cancelled") {
      return res.status(400).json({ success: false, message: "Choose a valid visit status." });
    }
    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) return res.status(404).json({ success: false, message: "Doctor profile is not configured." });
    const existing = await Appointment.findById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, message: "Appointment not found." });
    if (String(existing.doctorId) !== doctor.id) {
      return res.status(403).json({ success: false, message: "You can only update your own appointments." });
    }
    const nextStatus = {
      booked: "checked-in",
      "checked-in": "in-consultation",
      "in-consultation": "completed",
    }[existing.status];
    if (status !== nextStatus) {
      return res.status(400).json({ success: false, message: `Next status must be ${nextStatus || "unavailable"}.` });
    }
    const appointment = await Appointment.findOneAndUpdate(
      { _id: req.params.id, doctorId: doctor.id, status: existing.status },
      { $set: { status } },
      { new: true, runValidators: true },
    ).populate("patientId", "name phone");
    if (!appointment) return res.status(409).json({ success: false, message: "Appointment status changed before this update." });
    return res.json({ success: true, data: appointment });
  } catch (error) {
    return next(error);
  }
});

export default router;
