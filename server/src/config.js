import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverEnvPath = path.resolve(__dirname, "../.env");
dotenv.config({ path: serverEnvPath });
dotenv.config();

function cleanEnv(name) {
  return (process.env[name] || "").trim();
}

export const config = {
  port: Number(process.env.PORT || 8080),
  clientOrigin: cleanEnv("CLIENT_ORIGIN") || "http://localhost:5173",
  mongoUri: cleanEnv("MONGODB_URI"),
  jwtSecret: cleanEnv("JWT_SECRET") || "dev-only-change-me",
  encryptionKey: cleanEnv("ENCRYPTION_KEY") || "dev-only-32-byte-secret-change-me",
  groqApiKey: cleanEnv("GROQ_API_KEY"),
  groqModel: cleanEnv("GROQ_MODEL") || "llama-3.3-70b-versatile",
  geminiApiKey: cleanEnv("GEMINI_API_KEY"),
  geminiModel: cleanEnv("GEMINI_MODEL") || "gemini-2.5-flash",
  ragDataDir: cleanEnv("RAG_DATA_DIR") || "./data",
  overpassUrl: cleanEnv("OVERPASS_URL") || "https://overpass-api.de/api/interpreter",
  mongoDnsServers: cleanEnv("MONGODB_DNS_SERVERS") || "8.8.8.8,1.1.1.1"
};

export const allowedOrigins = [
  config.clientOrigin,
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174"
].filter(Boolean);

export const MEDICAL_DISCLAIMER =
  "This AI medical assistant provides educational information only. It is not a diagnosis, prescription, or replacement for care from a licensed clinician. For severe, worsening, or emergency symptoms, contact local emergency services immediately.";
