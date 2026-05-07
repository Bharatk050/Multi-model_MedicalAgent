import crypto from "crypto";
import jwt from "jsonwebtoken";
import { config } from "./config.js";

function key() {
  return crypto.createHash("sha256").update(config.encryptionKey).digest();
}

export function encryptJson(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}.${tag.toString("base64")}.${encrypted.toString("base64")}`;
}

export function decryptJson(payload, fallback = null) {
  if (!payload) return fallback;
  const [ivRaw, tagRaw, dataRaw] = payload.split(".");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key(), Buffer.from(ivRaw, "base64"));
  decipher.setAuthTag(Buffer.from(tagRaw, "base64"));
  const decrypted = Buffer.concat([decipher.update(Buffer.from(dataRaw, "base64")), decipher.final()]);
  return JSON.parse(decrypted.toString("utf8"));
}

export function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), email: user.email, name: user.name }, config.jwtSecret, { expiresIn: "7d" });
}

export function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret);
}
