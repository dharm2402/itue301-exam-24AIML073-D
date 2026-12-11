import mongoose from "mongoose";

export function validateAppointment(req, res, next) {
  const { doctorId, date: dateValue, timeSlot, visitType } = req.body || {};
  if (!mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: "doctorId must be a valid MongoDB ObjectId." });
  }
  if (typeof dateValue !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
    return res.status(400).json({ success: false, message: "Date must use YYYY-MM-DD format." });
  }

  const date = new Date(`${dateValue}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== dateValue) {
    return res.status(400).json({ success: false, message: "Date must be a valid calendar date." });
  }
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (date < today) {
    return res.status(400).json({ success: false, message: "Appointment date cannot be in the past." });
  }
  if (typeof timeSlot !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(timeSlot)) {
    return res.status(400).json({ success: false, message: "timeSlot must use a valid 24-hour HH:mm value." });
  }
  if (!["in-person", "video"].includes(visitType)) {
    return res.status(400).json({ success: false, message: "visitType must be in-person or video." });
  }

  req.validatedAppointment = { doctorId, date, dateValue, timeSlot, visitType };
  return next();
}
