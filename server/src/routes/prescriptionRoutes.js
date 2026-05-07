import express from "express";
import multer from "multer";
import { requireAuth } from "../middleware/auth.js";
import { Prescription } from "../models/Prescription.js";
import { logActivity } from "../services/activityService.js";
import { extractPrescription } from "../services/geminiService.js";
import { memory, nowDoc, usingMemoryDb } from "../services/memoryStore.js";

const upload = multer({ dest: "uploads/", limits: { fileSize: 10 * 1024 * 1024 } });
export const prescriptionRoutes = express.Router();

prescriptionRoutes.post("/extract", requireAuth, upload.single("prescription"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Prescription image or PDF is required" });
  const result = await extractPrescription(req.file);
  const payload = {
    userId: req.user.sub,
    medicines: result.medicines || [],
    doctorInstructions: result.doctorInstructions || [],
    rawText: result.rawText || "",
    uncertainties: result.uncertainties || [],
    safetyWarnings: result.safetyWarnings || [],
    file: {
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size
    },
    extractionModel: result.extractionModel,
    disclaimer: result.disclaimer
  };
  const saved = usingMemoryDb() ? nowDoc(payload) : await Prescription.create(payload);
  if (usingMemoryDb()) memory.prescriptions.push(saved);
  await logActivity(req.user.sub, "prescription_extracted", {
    medicineCount: payload.medicines.length,
    fileType: req.file.mimetype,
    model: result.extractionModel
  }, saved._id);
  res.json({ ...result, prescriptionId: saved._id });
});
