import jwt from "jsonwebtoken";
import mongoose from "mongoose";

export async function authGuard(req, res, next) {
  const authorization = req.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "Authentication token required." });
  }

  try {
    const payload = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
    if (
      !payload ||
      typeof payload !== "object" ||
      typeof payload.id !== "string" ||
      !mongoose.isValidObjectId(payload.id) ||
      typeof payload.role !== "string"
    ) {
      return res.status(401).json({ success: false, message: "Invalid authentication token." });
    }
    req.user = { id: payload.id, role: payload.role };
    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError") {
      return res.status(401).json({ success: false, message: "Invalid or expired authentication token." });
    }
    return next(error);
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "You do not have permission to perform this action." });
    }
    return next();
  };
}
