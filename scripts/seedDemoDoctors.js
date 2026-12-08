import "dotenv/config";
import mongoose from "mongoose";
import Doctor from "../src/server/models/Doctor.js";

const demoDoctors = [
  { name: "Anaya Desai (Demo)", specialization: "General Medicine", consultationFee: 500 },
  { name: "Rohan Mehta (Demo)", specialization: "Cardiology", consultationFee: 800 },
  { name: "Mira Shah (Demo)", specialization: "Dermatology", consultationFee: 650 },
  {
    name: "Kabir Patel (Demo)",
    specialization: "Orthopedics",
    consultationFee: 900,
    isAvailable: false,
  },
];

await mongoose.connect(process.env.MONGO_URI || "");
try {
  for (const profile of demoDoctors) {
    await Doctor.updateOne(
      { name: profile.name, userId: { $exists: false } },
      { $setOnInsert: { ...profile, isAvailable: profile.isAvailable ?? true } },
      { upsert: true, runValidators: true },
    );
  }
  console.info(`Seeded ${demoDoctors.length} fictional demo doctor profiles.`);
} finally {
  await mongoose.disconnect();
}
