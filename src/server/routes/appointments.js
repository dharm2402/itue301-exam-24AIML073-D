import { randomBytes } from "node:crypto";
import { Router } from "express";
import Appointment, { APPOINTMENT_STATUSES, TIME_SLOTS } from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";
import { authGuard, authorize } from "../middleware/auth.js";
import { queueAppointmentEvent } from "../appointmentEvents.js";

const router = Router();

router.post("/", authGuard, authorize("patient"), async (req, res, next) => {
  try {
    const { doctorId, date: dateValue, timeSlot, visitType } = req.body;
    if (!doctorId || !dateValue || !TIME_SLOTS.includes(timeSlot)) {
      return res.status(400).json({ message: "Choose a doctor, date, and valid time slot." });
    }
    if (!["in-person", "video"].includes(visitType)) {
      return res.status(400).json({ message: "Visit type must be in-person or video." });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
      return res.status(400).json({ message: "Date must use YYYY-MM-DD format." });
    }
    const date = new Date(`${dateValue}T00:00:00.000Z`);
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    if (Number.isNaN(date.getTime()) || date < today) {
      return res.status(400).json({ message: "Appointment date cannot be in the past." });
    }

    const doctor = await Doctor.findOne({ _id: doctorId, isAvailable: true });
    if (!doctor) return res.status(404).json({ message: "Doctor is unavailable or does not exist." });
    const fee = visitType === "video"
      ? Math.round(doctor.consultationFee * 0.8)
      : doctor.consultationFee;
    const appointment = await Appointment.create({
      appointmentNo: `MS-${Date.now()}-${randomBytes(3).toString("hex").toUpperCase()}`,
      patientId: req.user.id,
      doctorId: doctor.id,
      date,
      timeSlot,
      visitType,
      fee,
      status: "booked",
      slotKey: `${doctor.id}:${dateValue}:${timeSlot}`,
    });
    const populated = await appointment.populate("doctorId", "name specialization");
    queueAppointmentEvent("booked", appointment.appointmentNo);
    return res.status(201).json({ data: populated });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.slotKey) {
      return res.status(409).json({ message: "That doctor and time slot is already booked." });
    }
    return next(error);
  }
});

router.get("/my", authGuard, authorize("patient"), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate("doctorId", "name specialization")
      .sort({ date: 1, timeSlot: 1 });
    return res.json({ data: appointments });
  } catch (error) {
    return next(error);
  }
});

router.patch("/:id/cancel", authGuard, authorize("patient"), async (req, res, next) => {
  try {
    const appointment = await Appointment.findOneAndUpdate(
      { _id: req.params.id, patientId: req.user.id, status: "booked" },
      { $set: { status: "cancelled" }, $unset: { slotKey: 1 } },
      { new: true, runValidators: true },
    ).populate("doctorId", "name specialization");
    if (!appointment) {
      return res.status(404).json({ message: "Bookable appointment was not found." });
    }
    queueAppointmentEvent("cancelled", appointment.appointmentNo);
    return res.json({ data: appointment });
  } catch (error) {
    return next(error);
  }
});

router.get("/doctor", authGuard, authorize("doctor"), async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) return res.status(404).json({ message: "Doctor profile is not configured." });
    const appointments = await Appointment.find({ doctorId: doctor.id })
      .populate("patientId", "name phone")
      .sort({ date: 1, timeSlot: 1 });
    return res.json({ data: appointments });
  } catch (error) {
    return next(error);
  }
});

router.patch("/:id/status", authGuard, authorize("doctor"), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!APPOINTMENT_STATUSES.includes(status) || status === "cancelled") {
      return res.status(400).json({ message: "Choose a valid visit status." });
    }
    const doctor = await Doctor.findOne({ userId: req.user.id });
    if (!doctor) return res.status(404).json({ message: "Doctor profile is not configured." });
    const appointment = await Appointment.findOneAndUpdate(
      { _id: req.params.id, doctorId: doctor.id, status: { $nin: ["completed", "cancelled"] } },
      { $set: { status } },
      { new: true, runValidators: true },
    ).populate("patientId", "name phone");
    if (!appointment) return res.status(404).json({ message: "Active appointment was not found." });
    queueAppointmentEvent(status, appointment.appointmentNo);
    return res.json({ data: appointment });
  } catch (error) {
    return next(error);
  }
});

export default router;
