import express from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { buildRagIndex, ingestTrustedText, retrieveMedicalContext } from "../services/ragService.js";

export const ragRoutes = express.Router();

ragRoutes.post("/ingest", requireAuth, validate(z.object({
  title: z.string().min(2),
  sourceUrl: z.string().url().optional().or(z.literal("")),
  text: z.string().min(50)
})), async (req, res) => {
  res.status(201).json(await ingestTrustedText(req.body));
});

ragRoutes.post("/search", requireAuth, validate(z.object({ query: z.string().min(2) })), async (req, res) => {
  res.json(await retrieveMedicalContext(req.body.query));
});

ragRoutes.post("/rebuild", requireAuth, async (_req, res) => {
  res.json({ chunks: await buildRagIndex() });
});
