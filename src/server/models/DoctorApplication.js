import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["license", "identity", "qualification"], required: true },
    originalName: { type: String, required: true, maxlength: 180 },
    mimeType: { type: String, enum: ["application/pdf", "image/jpeg", "image/png"], required: true },
    size: { type: Number, required: true, max: 5 * 1024 * 1024 },
    sha256: { type: String, required: true, match: /^[a-f\d]{64}$/ },
    data: { type: Buffer, required: true, select: false },
  },
  { _id: true },
);

const doctorApplicationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    licenseNumber: { type: String, required: true, trim: true, maxlength: 80 },
    qualifications: { type: String, required: true, trim: true, minlength: 5, maxlength: 1000 },
    specialization: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    consultationFee: { type: Number, required: true, min: 1, max: 100000 },
    legalConsent: { type: Boolean, required: true, enum: [true] },
    consentedAt: { type: Date, required: true },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", required: true },
    documents: {
      type: [documentSchema],
      required: true,
      validate: {
        validator(documents) {
          return ["license", "identity", "qualification"].every(
            (kind) => documents.some((document) => document.kind === kind),
          );
        },
        message: "License, identity, and qualification documents are required.",
      },
    },
    reviewedAt: { type: Date, default: null },
    reviewNote: { type: String, maxlength: 500, default: "" },
  },
  { timestamps: true, collection: "DoctorApplication" },
);

export default mongoose.models.DoctorApplication ||
  mongoose.model("DoctorApplication", doctorApplicationSchema);
