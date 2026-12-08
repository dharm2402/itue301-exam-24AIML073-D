import mongoose from "mongoose";

const doctorSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", unique: true, sparse: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    specialization: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    consultationFee: { type: Number, required: true, min: 1, max: 100000 },
    isAvailable: { type: Boolean, required: true, default: true },
  },
  { timestamps: true, collection: "Doctor" },
);

export default mongoose.models.Doctor || mongoose.model("Doctor", doctorSchema);
