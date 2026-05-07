import express from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { MedicineSearch } from "../models/MedicineSearch.js";
import { logActivity } from "../services/activityService.js";
import { compareMedicines } from "../services/medicineService.js";
import { memory, nowDoc, usingMemoryDb } from "../services/memoryStore.js";

export const medicineRoutes = express.Router();

const compareSchema = z.object({
  query: z.string().min(2).max(200),
  prescriptionId: z.string().min(1).optional(),
  source: z.enum(["manual", "prescription"]).default("manual")
});

medicineRoutes.post("/compare", requireAuth, validate(compareSchema), async (req, res) => {
  const result = await compareMedicines(req.body.query);
  const payload = {
    userId: req.user.sub,
    prescriptionId: req.body.prescriptionId || undefined,
    query: req.body.query,
    bestValue: result.bestValue,
    alternatives: result.alternatives || [],
    note: result.note,
    source: req.body.source
  };
  const saved = usingMemoryDb() ? nowDoc(payload) : await MedicineSearch.create(payload);
  if (usingMemoryDb()) memory.medicineSearches.push(saved);
  await logActivity(req.user.sub, "medicine_compared", {
    query: req.body.query,
    source: req.body.source,
    prescriptionId: req.body.prescriptionId || ""
  }, saved._id);
  res.json({ ...result, medicineSearchId: saved._id });
});
