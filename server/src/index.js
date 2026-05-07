import cors from "cors";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { allowedOrigins, config, MEDICAL_DISCLAIMER } from "./config.js";
import { connectDb } from "./db.js";
import { authRoutes } from "./routes/authRoutes.js";
import { assistantRoutes } from "./routes/assistantRoutes.js";
import { prescriptionRoutes } from "./routes/prescriptionRoutes.js";
import { locationRoutes } from "./routes/locationRoutes.js";
import { medicineRoutes } from "./routes/medicineRoutes.js";
import { ragRoutes } from "./routes/ragRoutes.js";
import { reminderRoutes } from "./routes/reminderRoutes.js";
import { reportRoutes } from "./routes/reportRoutes.js";
import { healthRoutes } from "./routes/healthRoutes.js";
import { buildRagIndex } from "./services/ragService.js";
import { getServiceStatus } from "./services/statusService.js";

const app = express();

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error(`CORS blocked origin: ${origin}`));
  },
  credentials: true
}));
app.use(express.json({ limit: "2mb" }));
app.use(rateLimit({ windowMs: 60_000, limit: 120 }));

app.get("/api/health", (_req, res) => res.json({ ok: true, disclaimer: MEDICAL_DISCLAIMER }));
app.get("/api/config/status", async (_req, res) => res.json(await getServiceStatus()));
app.use("/api/auth", authRoutes);
app.use("/api/assistant", assistantRoutes);
app.use("/api/prescriptions", prescriptionRoutes);
app.use("/api/location", locationRoutes);
app.use("/api/medicines", medicineRoutes);
app.use("/api/rag", ragRoutes);
app.use("/api/reminders", reminderRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/health", healthRoutes);
app.use("/api/health-analysis", healthRoutes);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Server error" });
});

console.log(`MongoDB configured: ${Boolean(config.mongoUri)}`);
console.log(`Gemini configured: ${Boolean(config.geminiApiKey)} (${config.geminiModel})`);
console.log(`Groq configured: ${Boolean(config.groqApiKey)} (${config.groqModel})`);
await connectDb();
await buildRagIndex();

app.listen(config.port, () => console.log(`MedicalAgent API running on http://localhost:${config.port}`));
