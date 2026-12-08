import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["license", "identity", "qualification"], required: true },
    originalName: { type: String, required: true, maxlength: 180 },
    mimeType: { type: String, enum: ["application/pdf", "image/jpeg", "image/png"], required: true },
    size: { type: Number, required: true, max: 5 * 1024 * 1024 },
    sha256: { type: String, required: true, match: /^[a-f\d]{64}$/ },
    encryptedData: { type: Buffer, required: true, select: false },
    iv: { type: String, required: true, match: /^[a-f\d]{24}$/ },
    authTag: { type: String, required: true, match: /^[a-f\d]{32}$/ },
  },
  { _id: true },
);

const doctorSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", unique: true, sparse: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    specialization: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    consultationFee: { type: Number, required: true, min: 100, max: 5000 },
    isAvailable: { type: Boolean, required: true, default: true },
    licenseNumber: { type: String, unique: true, sparse: true, trim: true, maxlength: 80 },
    qualifications: { type: String, trim: true, minlength: 5, maxlength: 1000 },
    legalConsent: { type: Boolean, enum: [true] },
    consentedAt: { type: Date },
    applicationStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "approved",
      required: true,
    },
    documents: { type: [documentSchema], default: [] },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, maxlength: 500, default: "" },
  },
  { timestamps: true, collection: "Doctor" },
);

export default mongoose.models.Doctor || mongoose.model("Doctor", doctorSchema);
