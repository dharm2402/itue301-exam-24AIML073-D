import "dotenv/config";
import mongoose from "mongoose";
import Doctor from "../src/server/models/Doctor.js";
import User from "../src/server/models/User.js";

const {
  DOCTOR_NAME,
  DOCTOR_EMAIL,
  DOCTOR_PASSWORD,
  DOCTOR_PHONE,
  DOCTOR_SPECIALIZATION,
  DOCTOR_FEE,
} = process.env;

if (
  !DOCTOR_NAME ||
  !DOCTOR_EMAIL ||
  !DOCTOR_PASSWORD ||
  !DOCTOR_PHONE ||
  !DOCTOR_SPECIALIZATION ||
  !DOCTOR_FEE
) {
  throw new Error(
    "Set DOCTOR_NAME, DOCTOR_EMAIL, DOCTOR_PASSWORD, DOCTOR_PHONE, DOCTOR_SPECIALIZATION, and DOCTOR_FEE in .env.",
  );
}

await mongoose.connect(process.env.MONGO_URI || "");
let user;
try {
  user = await User.create({
    name: DOCTOR_NAME,
    email: DOCTOR_EMAIL,
    password: DOCTOR_PASSWORD,
    phone: DOCTOR_PHONE,
    role: "doctor",
  });
  const doctor = await Doctor.create({
    userId: user.id,
    name: DOCTOR_NAME,
    specialization: DOCTOR_SPECIALIZATION,
    consultationFee: Number(DOCTOR_FEE),
    isAvailable: true,
  });
  console.info(`Created doctor login ${user.email} and profile ${doctor.id}.`);
} catch (error) {
  if (user) {
    try {
      await User.findByIdAndDelete(user.id);
    } catch (cleanupError) {
      console.error("Could not remove incomplete doctor login:", cleanupError.message);
    }
  }
  throw error;
} finally {
  await mongoose.disconnect();
}
