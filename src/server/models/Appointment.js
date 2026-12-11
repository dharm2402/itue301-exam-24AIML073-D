import mongoose from "mongoose";

export const APPOINTMENT_STATUSES = [
  "booked", "checked-in", "in-consultation", "completed", "cancelled",
];

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: { type: String, required: true, unique: true, index: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true, index: true },
    date: { type: Date, required: true },
    timeSlot: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    visitType: { type: String, required: true, enum: ["in-person", "video"], default: "in-person" },
    fee: { type: Number, required: true, min: 0 },
    status: { type: String, required: true, enum: APPOINTMENT_STATUSES, default: "booked" },
  },
  { timestamps: true, collection: "Appointment" },
);

appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ["booked", "checked-in", "in-consultation", "completed"] } },
  },
);
appointmentSchema.index({ patientId: 1, date: -1 });

export default mongoose.models.Appointment || mongoose.model("Appointment", appointmentSchema);
