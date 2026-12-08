import { createHash } from "node:crypto";
import multer from "multer";
import { encryptDocument } from "../documentEncryption.js";

const allowedTypes = new Set(["application/pdf", "image/jpeg", "image/png"]);

export const uploadDoctorDocuments = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 3,
    fields: 12,
    parts: 16,
  },
  fileFilter(_req, file, callback) {
    if (!allowedTypes.has(file.mimetype)) {
      const error = new Error("Documents must be PDF, JPEG, or PNG files.");
      error.status = 400;
      return callback(error);
    }
    return callback(null, true);
  },
}).fields([
  { name: "licenseDocument", maxCount: 1 },
  { name: "identityDocument", maxCount: 1 },
  { name: "qualificationDocument", maxCount: 1 },
]);

export function verifyDoctorDocumentSignatures(req, res, next) {
  const fileKinds = {
    licenseDocument: "license",
    identityDocument: "identity",
    qualificationDocument: "qualification",
  };
  const documents = [];
  for (const [field, kind] of Object.entries(fileKinds)) {
    const file = req.files?.[field]?.[0];
    if (!file) {
      return res.status(400).json({
        success: false,
        message: `Upload the required ${kind} document.`,
      });
    }
    const bytes = file.buffer;
    const validSignature =
      (file.mimetype === "application/pdf" && bytes.subarray(0, 5).toString() === "%PDF-") ||
      (file.mimetype === "image/png" &&
        bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) ||
      (file.mimetype === "image/jpeg" &&
        bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff);
    if (!validSignature) {
      return res.status(400).json({
        success: false,
        message: `The ${kind} document contents do not match its file type.`,
      });
    }
    const encryptedDocument = encryptDocument(bytes);
    documents.push({
      kind,
      originalName: file.originalname.replace(/[^\w.-]/g, "_").slice(0, 180),
      mimeType: file.mimetype,
      size: file.size,
      sha256: createHash("sha256").update(file.buffer).digest("hex"),
      ...encryptedDocument,
    });
  }
  req.doctorDocuments = documents;
  return next();
}
