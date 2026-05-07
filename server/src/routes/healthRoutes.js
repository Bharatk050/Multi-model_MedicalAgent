import express from "express";
import { z } from "zod";
import { MEDICAL_DISCLAIMER } from "../config.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { Consultation } from "../models/Consultation.js";
import { MedicineSearch } from "../models/MedicineSearch.js";
import { Prescription } from "../models/Prescription.js";
import { Reminder } from "../models/Reminder.js";
import { generateMedicalGuidance } from "../services/groqService.js";
import { memory, usingMemoryDb } from "../services/memoryStore.js";
import { retrieveMedicalContext } from "../services/ragService.js";

export const healthRoutes = express.Router();

function asList(value) {
  return Array.isArray(value) ? value.filter(Boolean) : [];
}

function topItems(rows, field, limit = 8) {
  const counts = new Map();
  for (const row of rows) {
    for (const item of asList(row.response?.[field])) {
      const key = typeof item === "string" ? item : item.name || item.title || "";
      if (!key) continue;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([name, count]) => ({ name, count }));
}

function increment(map, raw, count = 1) {
  const name = typeof raw === "string" ? raw.trim() : raw?.name?.trim?.() || raw?.medicine?.trim?.() || "";
  if (!name) return;
  map.set(name, (map.get(name) || 0) + count);
}

function ranked(map, limit = 8) {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([name, count]) => ({ name, count }));
}

function trendByDay(rows) {
  const byDay = rows.reduce((acc, row) => {
    const date = new Date(row.createdAt).toISOString().slice(0, 10);
    acc[date] = (acc[date] || 0) + 1;
    return acc;
  }, {});
  return Object.entries(byDay)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));
}

function tokenizeHealthText(text) {
  const stop = new Set(["and", "the", "with", "for", "from", "have", "having", "this", "that", "what", "when", "where", "which", "about", "pain", "feel", "feeling", "please", "help"]);
  return String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 2 && !stop.has(token));
}

async function findUserConsultations(userId, limit = 200) {
  if (usingMemoryDb()) {
    return memory.consultations
      .filter((row) => row.userId === userId)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit);
  }
  return Consultation.find({ userId }).sort({ createdAt: -1 }).limit(limit).lean();
}

async function findUserPrescriptions(userId, limit = 200) {
  if (usingMemoryDb()) {
    return memory.prescriptions
      .filter((row) => row.userId === userId)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit);
  }
  return Prescription.find({ userId }).sort({ createdAt: -1 }).limit(limit).lean();
}

async function findUserMedicineSearches(userId, limit = 200) {
  if (usingMemoryDb()) {
    return memory.medicineSearches
      .filter((row) => row.userId === userId)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit);
  }
  return MedicineSearch.find({ userId }).sort({ createdAt: -1 }).limit(limit).lean();
}

async function findUserReminders(userId, limit = 200) {
  if (usingMemoryDb()) {
    return memory.reminders
      .filter((row) => row.userId === userId)
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit);
  }
  return Reminder.find({ userId }).sort({ createdAt: -1 }).limit(limit).lean();
}

function buildHealthAnalysis({ consultations, prescriptions, medicineSearches, reminders }) {
  const symptomTerms = new Map();
  const medicines = new Map();

  for (const row of consultations) {
    for (const term of tokenizeHealthText(row.input)) increment(symptomTerms, term);
    for (const item of asList(row.response?.symptoms)) increment(symptomTerms, item);
    for (const item of asList(row.response?.otcMedicines)) increment(medicines, item);
    for (const item of asList(row.response?.prescribedMedicines)) increment(medicines, item);
  }

  for (const row of prescriptions) {
    for (const item of asList(row.medicines)) increment(medicines, item);
  }

  for (const row of medicineSearches) increment(medicines, row.query);
  for (const row of reminders) increment(medicines, row.medicine);

  const activeReminderCount = reminders.filter((row) => row.active !== false).length;
  const prescriptionExtractionCount = prescriptions.length;
  const emergencyWarningIndicators = topItems(consultations, "emergencyWarningSigns", 10);

  const insights = [];
  if (consultations.length) insights.push("Review recurring symptoms and warning signs with a licensed clinician, especially if they are worsening or repeated across visits.");
  if (prescriptionExtractionCount) insights.push("Prescription extraction can be inaccurate for unclear handwriting or images. Confirm medicine name, dose, timing, and duration before using reminders.");
  if (activeReminderCount) insights.push("Active reminders show medicines that may need adherence tracking. Mark reminders inactive when a medicine course is complete.");
  if (emergencyWarningIndicators.length) insights.push("Repeated emergency warning indicators should be treated cautiously. Seek urgent care for severe, sudden, or worsening symptoms.");
  if (!insights.length) insights.push("No stored medical activity yet. Consultations, prescriptions, medicine searches, and reminders will appear here after use.");

  return {
    totalConsultations: consultations.length,
    consultationTrendByDay: trendByDay(consultations),
    timeline: trendByDay(consultations),
    frequentSymptomsOrConditions: ranked(symptomTerms, 12),
    commonSymptoms: topItems(consultations, "symptoms", 8),
    commonRiskFactors: topItems(consultations, "riskFactors", 8),
    medicineNamesSeen: ranked(medicines, 12),
    prescriptionExtractionCount,
    activeReminderCount,
    missedReminderCount: 0,
    reminderTrackingBasis: "Reminder records currently track active/inactive status, not dose-level missed events.",
    emergencyWarningIndicators,
    emergencyWarningSigns: emergencyWarningIndicators,
    recentConsultations: consultations.slice(0, 5).map((row) => ({
      id: row._id,
      input: row.input,
      createdAt: row.createdAt,
      overview: row.response?.overview || ""
    })),
    recentPrescriptions: prescriptions.slice(0, 5).map((row) => ({
      id: row._id,
      medicines: asList(row.medicines).map((medicine) => medicine.name || medicine).filter(Boolean),
      createdAt: row.createdAt,
      file: row.file
    })),
    recentMedicineSearches: medicineSearches.slice(0, 5).map((row) => ({
      id: row._id,
      query: row.query,
      source: row.source,
      bestValue: row.bestValue,
      createdAt: row.createdAt
    })),
    recentReminders: reminders.slice(0, 5).map((row) => ({
      id: row._id,
      medicine: row.medicine,
      dose: row.dose,
      schedule: row.schedule,
      source: row.source,
      active: row.active !== false
    })),
    insights,
    cautionNotes: [
      "This dashboard summarizes stored app activity only and is not a diagnosis.",
      "Use emergency services for severe chest pain, breathing trouble, stroke signs, fainting, blue lips, confusion, or rapidly worsening symptoms."
    ],
    disclaimer: MEDICAL_DISCLAIMER
  };
}

healthRoutes.get(["/summary", "/analysis"], requireAuth, async (req, res) => {
  const rows = await findUserConsultations(req.user.sub);
  const [prescriptions, medicineSearches, reminders] = await Promise.all([
    findUserPrescriptions(req.user.sub),
    findUserMedicineSearches(req.user.sub),
    findUserReminders(req.user.sub)
  ]);
  res.json(buildHealthAnalysis({ consultations: rows, prescriptions, medicineSearches, reminders }));
});

healthRoutes.post("/triage", requireAuth, validate(z.object({
  input: z.string().min(2).max(4000),
  language: z.string().default("en")
})), async (req, res) => {
  const context = await retrieveMedicalContext(req.body.input);
  const response = await generateMedicalGuidance({
    input: req.body.input,
    language: req.body.language,
    context
  });
  res.json({ response, citations: response.citations || context, disclaimer: MEDICAL_DISCLAIMER });
});
