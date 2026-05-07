import express from "express";
import { jsPDF } from "jspdf";
import { requireAuth } from "../middleware/auth.js";
import { Consultation } from "../models/Consultation.js";
import { MEDICAL_DISCLAIMER } from "../config.js";
import { memory, usingMemoryDb } from "../services/memoryStore.js";

export const reportRoutes = express.Router();

reportRoutes.get("/consultation/:id.pdf", requireAuth, async (req, res) => {
  const row = usingMemoryDb()
    ? memory.consultations.find((item) => item._id === req.params.id && item.userId === req.user.sub)
    : await Consultation.findOne({ _id: req.params.id, userId: req.user.sub });
  if (!row) return res.status(404).json({ error: "Consultation not found" });
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.text("Medical Assistant Consultation", 14, 18);
  doc.setFontSize(10);
  doc.text(`Input: ${row.input}`, 14, 30, { maxWidth: 180 });
  doc.text(`Overview: ${row.response.overview || ""}`, 14, 48, { maxWidth: 180 });
  doc.text(`Emergency signs: ${(row.response.emergencyWarningSigns || []).join(", ")}`, 14, 78, { maxWidth: 180 });
  doc.text(MEDICAL_DISCLAIMER, 14, 112, { maxWidth: 180 });
  const pdf = Buffer.from(doc.output("arraybuffer"));
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename=consultation-${row._id}.pdf`);
  res.send(pdf);
});
