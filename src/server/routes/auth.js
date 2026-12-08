import { Router } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { authGuard } from "../middleware/auth.js";

const router = Router();

function createToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" },
  );
}

router.post("/register", async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body || {};
    const user = await User.create({ name, email, password, phone, role: "patient" });
    return res.status(201).json({
      success: true,
      data: { user, role: user.role, token: createToken(user) },
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const email = String(req.body?.email || "").toLowerCase().trim();
    const user = await User.findOne({ email }).select("+password");
    const passwordMatches = user && await user.comparePassword(String(req.body?.password || ""));
    if (!passwordMatches) {
      return res.status(401).json({ success: false, message: "Email or password is incorrect." });
    }
    return res.json({
      success: true,
      data: { user, role: user.role, token: createToken(user) },
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", authGuard, (req, res) => {
  res.json({ success: true, data: { user: req.user, role: req.user.role } });
});

export default router;
