import mongoose from "mongoose";

export const TIME_SLOTS = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30",
];
export const APPOINTMENT_STATUSES = [
  "booked", "checked-in", "in-consultation", "completed", "cancelled",
];

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: { type: String, required: true, unique: true, index: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true, index: true },
    date: { type: Date, required: true },
    timeSlot: { type: String, required: true, enum: TIME_SLOTS },
    visitType: { type: String, required: true, enum: ["in-person", "video"] },
    fee: { type: Number, required: true, min: 0, max: 100000 },
    status: { type: String, required: true, enum: APPOINTMENT_STATUSES, default: "booked" },
    slotKey: { type: String, unique: true, sparse: true, select: false },
  },
  { timestamps: true, collection: "Appointment" },
);

export default mongoose.models.Appointment || mongoose.model("Appointment", appointmentSchema);
