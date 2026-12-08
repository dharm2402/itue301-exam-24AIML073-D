import "dotenv/config";
import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import adminRoutes from "./src/server/routes/admin.js";
import appointmentRoutes from "./src/server/routes/appointments.js";
import authRoutes from "./src/server/routes/auth.js";
import doctorRoutes from "./src/server/routes/doctors.js";
import { errorHandler, notFoundHandler } from "./src/server/middleware/errors.js";
import { requestLogger } from "./src/server/middleware/requestLogger.js";
import "./listeners/reminderListener.js";

const app = express();
const port = Number(process.env.PORT || 5000);
const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5178,http://127.0.0.1:5178")
  .split(",")
  .map((origin) => origin.trim());

mongoose.set("bufferCommands", false);
app.use(requestLogger);
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "20kb" }));

app.get("/api/v1/health", (_req, res) => {
  res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({
    success: mongoose.connection.readyState === 1,
    status: mongoose.connection.readyState === 1 ? "ok" : "database-unavailable",
    message: mongoose.connection.readyState === 1
      ? "API and MongoDB are healthy."
      : "MongoDB is not connected.",
  });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/doctors", doctorRoutes);
app.use("/api/v1/appointments", appointmentRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must be set to a secret of at least 32 characters.");
}
if (Buffer.from(process.env.DOCUMENT_ENCRYPTION_KEY || "", "base64").length !== 32) {
  throw new Error("DOCUMENT_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
}

const server = app.listen(port, () => {
  console.info(`MediSlot API listening on http://localhost:${port}/api/v1`);
});

mongoose.connect(process.env.MONGO_URI || "")
  .then(() => console.info("Connected to MongoDB."))
  .catch((error) => console.error(`MongoDB connection failed: ${error.message}`));

function shutdown() {
  server.close(() => {
    mongoose.disconnect().finally(() => process.exit(0));
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
