import fs from "fs/promises";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { config, MEDICAL_DISCLAIMER } from "../config.js";

const SUPPORTED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"]);

function httpError(status, message, code = "GEMINI_ERROR") {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

function parseJsonFromText(text) {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
    throw httpError(422, "Gemini could not return readable prescription JSON. Try a clearer image or PDF.", "UNREADABLE_PRESCRIPTION");
  }
}

function normalizeExtraction(parsed) {
  return {
    medicines: Array.isArray(parsed.medicines) ? parsed.medicines : [],
    doctorInstructions: Array.isArray(parsed.doctorInstructions) ? parsed.doctorInstructions : [],
    rawText: typeof parsed.rawText === "string" ? parsed.rawText : "",
    uncertainties: Array.isArray(parsed.uncertainties) ? parsed.uncertainties : [],
    safetyWarnings: Array.isArray(parsed.safetyWarnings) ? parsed.safetyWarnings : [],
    disclaimer: MEDICAL_DISCLAIMER,
    extractionModel: config.geminiModel,
    provider: "gemini",
    fallbackUsed: false
  };
}

function mapGeminiError(error) {
  const message = `${error?.message || ""} ${error?.statusText || ""}`.toLowerCase();
  if (error.status === 400 || message.includes("api key not valid") || message.includes("invalid api key")) {
    return httpError(401, "Gemini rejected the API key. Check GEMINI_API_KEY in server/.env.", "INVALID_GEMINI_KEY");
  }
  if (error.status === 403 || message.includes("permission")) {
    return httpError(403, "Gemini access is not enabled for this API key or model.", "GEMINI_ACCESS_DENIED");
  }
  if (error.status === 429 || message.includes("quota")) {
    return httpError(429, "Gemini quota or rate limit was reached. Try again later or check your Google AI billing/quota.", "GEMINI_QUOTA");
  }
  if (error.status === 404 || message.includes("not found")) {
    return httpError(502, `Gemini model ${config.geminiModel} is unavailable. Check GEMINI_MODEL in server/.env.`, "GEMINI_MODEL_UNAVAILABLE");
  }
  return httpError(502, "Gemini prescription extraction failed. Try again with a clearer supported file.", "GEMINI_EXTRACTION_FAILED");
}

function demoExtractionWarning(reason) {
  return {
    medicines: [{ name: "Sample medicine", dosage: "500 mg", timing: "After food", duration: "As written by doctor" }],
    doctorInstructions: [reason],
    rawText: "Demo prescription extraction",
    uncertainties: [reason],
    safetyWarnings: [],
    disclaimer: MEDICAL_DISCLAIMER,
    extractionModel: "demo",
    provider: "demo",
    fallbackUsed: true,
    warning: "Live Gemini prescription extraction is unavailable. Showing a local demo fallback."
  };
}

export async function extractPrescription(file) {
  if (!SUPPORTED_MIME_TYPES.has(file.mimetype)) {
    throw httpError(415, "Unsupported prescription file type. Upload a JPEG, PNG, WebP, HEIC, HEIF, or PDF file.", "UNSUPPORTED_FILE_TYPE");
  }

  if (!config.geminiApiKey) {
    return demoExtractionWarning("GEMINI_API_KEY is not configured. Add it to server/.env to extract real prescription content.");
  }

  const genAI = new GoogleGenerativeAI(config.geminiApiKey);
  const model = genAI.getGenerativeModel({ model: config.geminiModel });
  const bytes = await fs.readFile(file.path);
  const prompt = [
    "Read this medical prescription image or PDF.",
    "Return only JSON with keys: medicines, doctorInstructions, rawText, uncertainties, safetyWarnings.",
    "medicines must be an array of objects with name, dosage, timing, duration, and notes.",
    "Do not invent unreadable text. Put unclear items in uncertainties."
  ].join(" ");

  try {
    const result = await model.generateContent([
      prompt,
      { inlineData: { data: bytes.toString("base64"), mimeType: file.mimetype } }
    ]);
    return normalizeExtraction(parseJsonFromText(result.response.text()));
  } catch (error) {
    if (error.status && error.code) throw error;
    try {
      throw mapGeminiError(error);
    } catch (mapped) {
      if (mapped.status === 401 || mapped.status === 403 || mapped.status === 429 || mapped.code === "UNSUPPORTED_FILE_TYPE") {
        throw mapped;
      }
      console.warn("Gemini extraction fallback:", error.message || mapped.message);
      return demoExtractionWarning("Gemini could not extract real prescription content from this file. Try a clearer supported image or PDF.");
    }
  }
}
