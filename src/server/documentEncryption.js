import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function getEncryptionKey() {
  const key = Buffer.from(process.env.DOCUMENT_ENCRYPTION_KEY || "", "base64");
  if (key.length !== 32) {
    throw new Error("DOCUMENT_ENCRYPTION_KEY must be a base64-encoded 32-byte key.");
  }
  return key;
}

export function encryptDocument(data) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encryptedData = Buffer.concat([cipher.update(data), cipher.final()]);
  return {
    encryptedData,
    iv: iv.toString("hex"),
    authTag: cipher.getAuthTag().toString("hex"),
  };
}

export function decryptDocument(document) {
  const decipher = createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(document.iv, "hex"),
  );
  decipher.setAuthTag(Buffer.from(document.authTag, "hex"));
  return Buffer.concat([
    decipher.update(document.encryptedData),
    decipher.final(),
  ]);
}
