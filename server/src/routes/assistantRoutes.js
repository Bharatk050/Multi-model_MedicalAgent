import express from "express";
import { z } from "zod";
import { MEDICAL_DISCLAIMER } from "../config.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { Consultation } from "../models/Consultation.js";
import { generateMedicalGuidance } from "../services/groqService.js";
import { retrieveMedicalContext } from "../services/ragService.js";
import { encryptJson } from "../security.js";
import { memory, nowDoc, usingMemoryDb } from "../services/memoryStore.js";
import { logActivity } from "../services/activityService.js";

export const assistantRoutes = express.Router();

assistantRoutes.post("/consult", requireAuth, validate(z.object({
  input: z.string().min(2).max(4000),
  language: z.string().default("en")
})), async (req, res) => {
  const context = await retrieveMedicalContext(req.body.input);
  const response = await generateMedicalGuidance({ input: req.body.input, language: req.body.language, context });
  if (usingMemoryDb()) {
    const saved = nowDoc({ userId: req.user.sub, input: req.body.input, language: req.body.language, response, citations: response.citations || context, encryptedContext: encryptJson(context) });
    memory.consultations.push(saved);
    await logActivity(req.user.sub, "consultation_created", { language: req.body.language }, saved._id);
    return res.json({ consultationId: saved._id, response, citations: response.citations || context, disclaimer: MEDICAL_DISCLAIMER });
  }
  const saved = await Consultation.create({
    userId: req.user.sub,
    input: req.body.input,
    language: req.body.language,
    response,
    citations: response.citations || context,
    encryptedContext: encryptJson(context)
  });
  await logActivity(req.user.sub, "consultation_created", { language: req.body.language }, saved._id);
  res.json({ consultationId: saved._id, response, citations: response.citations || context, disclaimer: MEDICAL_DISCLAIMER });
});

assistantRoutes.get("/history", requireAuth, async (req, res) => {
  if (usingMemoryDb()) return res.json(memory.consultations.filter((row) => row.userId === req.user.sub).sort((a, b) => b.createdAt - a.createdAt).slice(0, 50));
  const rows = await Consultation.find({ userId: req.user.sub }).sort({ createdAt: -1 }).limit(50);
  res.json(rows);
});

assistantRoutes.get("/analytics", requireAuth, async (req, res) => {
  if (usingMemoryDb()) {
    const rows = memory.consultations.filter((row) => row.userId === req.user.sub).sort((a, b) => a.createdAt - b.createdAt);
    const byDay = rows.reduce((acc, row) => {
      const day = row.createdAt.toISOString().slice(0, 10);
      acc[day] = (acc[day] || 0) + 1;
      return acc;
    }, {});
    return res.json({ totalConsultations: rows.length, timeline: Object.entries(byDay).map(([date, count]) => ({ date, count })) });
  }
  const rows = await Consultation.find({ userId: req.user.sub }).sort({ createdAt: 1 }).limit(200);
  const byDay = rows.reduce((acc, row) => {
    const day = row.createdAt.toISOString().slice(0, 10);
    acc[day] = (acc[day] || 0) + 1;
    return acc;
  }, {});
  res.json({ totalConsultations: rows.length, timeline: Object.entries(byDay).map(([date, count]) => ({ date, count })) });
});
