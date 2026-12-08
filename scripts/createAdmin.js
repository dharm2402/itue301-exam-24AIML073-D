import "dotenv/config";
import mongoose from "mongoose";
import User from "../src/server/models/User.js";

const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_PHONE } = process.env;
if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || !ADMIN_PHONE) {
  throw new Error("Set ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_PHONE in .env to seed the first admin.");
}

await mongoose.connect(process.env.MONGO_URI || "");
try {
  const existingAdmin = await User.findOne({ role: "admin" });
  if (existingAdmin) throw new Error("An admin account already exists.");
  const admin = await User.create({
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    phone: ADMIN_PHONE,
    role: "admin",
  });
  console.info(`Created initial admin account ${admin.email}.`);
} finally {
  await mongoose.disconnect();
}
