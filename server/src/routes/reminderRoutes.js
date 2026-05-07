import express from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { Reminder } from "../models/Reminder.js";
import { logActivity } from "../services/activityService.js";
import { memory, nowDoc, usingMemoryDb } from "../services/memoryStore.js";

export const reminderRoutes = express.Router();

const reminderSchema = z.object({
  medicine: z.string().min(1).max(200),
  dose: z.string().min(1).max(200),
  schedule: z.string().min(1).max(200),
  startDate: z.string().optional().or(z.literal("")),
  source: z.enum(["manual", "ai_otc", "prescription"]).default("manual"),
  sourceMedicineNotes: z.string().max(1000).optional().or(z.literal(""))
});

reminderRoutes.get("/", requireAuth, async (req, res) => {
  if (usingMemoryDb()) return res.json(memory.reminders.filter((row) => row.userId === req.user.sub).sort((a, b) => b.createdAt - a.createdAt));
  res.json(await Reminder.find({ userId: req.user.sub }).sort({ createdAt: -1 }));
});

reminderRoutes.post("/", requireAuth, validate(reminderSchema), async (req, res) => {
  if (usingMemoryDb()) {
    const saved = nowDoc({ ...req.body, userId: req.user.sub, active: true });
    memory.reminders.push(saved);
    await logActivity(req.user.sub, "reminder_created", { medicine: req.body.medicine, source: req.body.source }, saved._id);
    return res.status(201).json(saved);
  }
  const saved = await Reminder.create({ ...req.body, userId: req.user.sub });
  await logActivity(req.user.sub, "reminder_created", { medicine: req.body.medicine, source: req.body.source }, saved._id);
  res.status(201).json(saved);
});

reminderRoutes.patch("/:id", requireAuth, async (req, res) => {
  if (usingMemoryDb()) {
    const row = memory.reminders.find((item) => item._id === req.params.id && item.userId === req.user.sub);
    if (!row) return res.status(404).json({ error: "Reminder not found" });
    Object.assign(row, req.body, { updatedAt: new Date() });
    return res.json(row);
  }
  res.json(await Reminder.findOneAndUpdate({ _id: req.params.id, userId: req.user.sub }, req.body, { new: true }));
});
