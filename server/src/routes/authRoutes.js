import bcrypt from "bcryptjs";
import express from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { User } from "../models/User.js";
import { decryptJson, encryptJson, signToken } from "../security.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { memory, nowDoc, usingMemoryDb } from "../services/memoryStore.js";

export const authRoutes = express.Router();

authRoutes.post("/register", validate(z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  consent: z.boolean().refine(Boolean)
})), async (req, res) => {
  if (usingMemoryDb()) {
    if (memory.users.some((user) => user.email === req.body.email)) return res.status(409).json({ error: "Email already registered" });
    const user = nowDoc({
      name: req.body.name,
      email: req.body.email,
      passwordHash: await bcrypt.hash(req.body.password, 12),
      consentAcceptedAt: new Date(),
      profileEncrypted: encryptJson({ allergies: [], conditions: [], medicines: [], emergencyContact: "" })
    });
    memory.users.push(user);
    return res.status(201).json({ token: signToken(user), user: { id: user._id, name: user.name, email: user.email } });
  }
  const existing = await User.findOne({ email: req.body.email });
  if (existing) return res.status(409).json({ error: "Email already registered" });
  const user = await User.create({
    name: req.body.name,
    email: req.body.email,
    passwordHash: await bcrypt.hash(req.body.password, 12),
    consentAcceptedAt: new Date(),
    profileEncrypted: encryptJson({ allergies: [], conditions: [], medicines: [], emergencyContact: "" })
  });
  res.status(201).json({ token: signToken(user), user: { id: user._id, name: user.name, email: user.email } });
});

authRoutes.post("/login", validate(z.object({ email: z.string().email(), password: z.string().min(1) })), async (req, res) => {
  if (usingMemoryDb()) {
    const user = memory.users.find((item) => item.email === req.body.email);
    if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) return res.status(401).json({ error: "Invalid email or password" });
    return res.json({ token: signToken(user), user: { id: user._id, name: user.name, email: user.email } });
  }
  const user = await User.findOne({ email: req.body.email });
  if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) return res.status(401).json({ error: "Invalid email or password" });
  res.json({ token: signToken(user), user: { id: user._id, name: user.name, email: user.email } });
});

authRoutes.get("/me", requireAuth, async (req, res) => {
  if (usingMemoryDb()) {
    const user = memory.users.find((item) => item._id === req.user.sub);
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.json({ id: user._id, name: user.name, email: user.email, profile: decryptJson(user.profileEncrypted, {}) });
  }
  if (!mongoose.isValidObjectId(req.user.sub)) return res.status(401).json({ error: "Invalid or expired token" });
  const user = await User.findById(req.user.sub);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json({ id: user._id, name: user.name, email: user.email, profile: decryptJson(user.profileEncrypted, {}) });
});

authRoutes.put("/profile", requireAuth, async (req, res) => {
  if (usingMemoryDb()) {
    const user = memory.users.find((item) => item._id === req.user.sub);
    if (!user) return res.status(404).json({ error: "User not found" });
    user.profileEncrypted = encryptJson(req.body);
    return res.json({ profile: decryptJson(user.profileEncrypted, {}) });
  }
  if (!mongoose.isValidObjectId(req.user.sub)) return res.status(401).json({ error: "Invalid or expired token" });
  const user = await User.findByIdAndUpdate(req.user.sub, { profileEncrypted: encryptJson(req.body) }, { new: true });
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json({ profile: decryptJson(user.profileEncrypted, {}) });
});
