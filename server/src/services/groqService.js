import axios from "axios";
import { config, MEDICAL_DISCLAIMER } from "../config.js";

const RESPONSE_SCHEMA = {
  overview: "Brief condition overview",
  possibleCauses: ["Cause"],
  symptoms: ["Symptom"],
  riskFactors: ["Risk factor"],
  preventivePrecautions: ["Precaution"],
  otcMedicines: [{ name: "Medicine", notes: "General OTC use and safety notes" }],
  prescribedMedicines: [{ name: "Class/name", notes: "Must be prescribed by licensed clinician" }],
  homeRemedies: ["Home care"],
  emergencyWarningSigns: ["Urgent sign"],
  recommendedSpecialist: "Specialist type",
  recoveryGuidance: ["Recovery guidance"],
  citations: [{ title: "Source", source: "Document or URL" }],
  disclaimer: MEDICAL_DISCLAIMER
};

function normalizeMedicineList(value) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (typeof item === "string") return { name: item, notes: "General OTC use and safety notes. Confirm suitability with a pharmacist or clinician." };
      if (!item || typeof item !== "object") return null;
      const name = item.name || item.medicine || item.title || "";
      if (!name) return null;
      return {
        name,
        notes: item.notes || item.note || item.description || "General medicine safety notes. Confirm suitability with a pharmacist or clinician."
      };
    })
    .filter(Boolean);
}

function normalizeMedicalResponse(response, fallback) {
  return {
    ...response,
    otcMedicines: normalizeMedicineList(response.otcMedicines?.length ? response.otcMedicines : fallback.otcMedicines),
    prescribedMedicines: normalizeMedicineList(response.prescribedMedicines?.length ? response.prescribedMedicines : fallback.prescribedMedicines),
    disclaimer: response.disclaimer || MEDICAL_DISCLAIMER
  };
}

export function demoMedicalResponse(input, citations = []) {
  return {
    overview: `${input} can have several causes and should be interpreted with age, duration, severity, medical history, medicines, pregnancy status, allergies, and vital signs.`,
    possibleCauses: ["Infection or inflammation", "Medication or allergy-related reaction", "Lifestyle, stress, diet, or sleep factors", "Chronic medical condition requiring evaluation"],
    symptoms: ["Track onset, severity, triggers, associated pain, fever, breathing issues, hydration, and functional limitations"],
    riskFactors: ["Older age", "Pregnancy", "Immunocompromised state", "Diabetes, heart, kidney, lung, or liver disease", "Recent surgery or travel"],
    preventivePrecautions: ["Maintain hydration and rest", "Avoid known triggers", "Follow vaccination and hygiene guidance", "Seek routine evaluation for persistent symptoms"],
    otcMedicines: [
      { name: "Acetaminophen/paracetamol", notes: "May help fever or pain. Avoid overdose and use caution with liver disease or alcohol use." },
      { name: "Oral rehydration solution", notes: "Useful when fluid loss or poor intake is present." }
    ],
    prescribedMedicines: [{ name: "Condition-specific prescription therapy", notes: "Requires diagnosis and prescription from a licensed clinician." }],
    homeRemedies: ["Rest in a comfortable environment", "Use fluids and balanced meals as tolerated", "Monitor temperature, pain, breathing, and symptom progression"],
    emergencyWarningSigns: ["Chest pain", "Severe shortness of breath", "Confusion or fainting", "Blue lips", "Severe dehydration", "Weakness on one side", "Symptoms rapidly worsening"],
    recommendedSpecialist: "Primary care physician first; emergency medicine for red flags; relevant specialist based on confirmed diagnosis.",
    recoveryGuidance: ["Document symptoms and medicines", "Arrange medical review if symptoms persist or worsen", "Follow clinician instructions and complete prescribed courses"],
    citations,
    disclaimer: MEDICAL_DISCLAIMER,
    provider: "demo",
    fallbackUsed: true
  };
}

function httpError(status, message, code = "GROQ_ERROR") {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  return error;
}

function isRetryableGroqError(error) {
  const message = `${error?.message || ""} ${error?.statusText || ""}`.toLowerCase();
  if (error.status === 400 || error.status === 401 || message.includes("invalid api key")) {
    throw httpError(401, "Groq rejected the API key. Check GROQ_API_KEY in server/.env.", "INVALID_GROQ_KEY");
  }
  if (error.status === 403 || message.includes("permission")) {
    throw httpError(403, "Groq access is not enabled for this key or model.", "GROQ_ACCESS_DENIED");
  }
  if (error.status === 429 || message.includes("quota")) {
    throw httpError(429, "Groq quota or rate limit was reached. Try again later.", "GROQ_QUOTA");
  }
  if (error.status === 404 || message.includes("not found")) {
    throw httpError(502, `Groq model ${config.groqModel} is unavailable. Check GROQ_MODEL in server/.env.`, "GROQ_MODEL_UNAVAILABLE");
  }
  return true;
}

export async function generateMedicalGuidance({ input, language = "en", context = [] }) {
  if (!config.groqApiKey) {
    return {
      ...demoMedicalResponse(input, context),
      warning: "GROQ_API_KEY is not configured. Showing a local educational fallback."
    };
  }

  const system = `You are a cautious medical information assistant. Use the supplied trusted context when relevant. Return only valid JSON with these keys: ${Object.keys(RESPONSE_SCHEMA).join(", ")}. Never claim certainty, never prescribe controlled drugs, always include emergency signs and disclaimer. Language: ${language}.`;
  const user = `Patient query: ${input}\n\nTrusted context:\n${context.map((c, i) => `[${i + 1}] ${c.title}: ${c.excerpt}`).join("\n")}`;

  try {
    const { data } = await axios.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model: config.groqModel,
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user }
        ]
      },
      { headers: { Authorization: `Bearer ${config.groqApiKey}` } }
    );

    const parsed = JSON.parse(data.choices[0].message.content);
    const fallback = demoMedicalResponse(input, context);
    return normalizeMedicalResponse({
      ...fallback,
      ...parsed,
      citations: parsed.citations?.length ? parsed.citations : context,
      provider: "groq",
      fallbackUsed: false
    }, fallback);
  } catch (error) {
    if (error.status || error.response?.status) {
      const normalized = error.status || error.response?.status;
      error.status = normalized;
    }
    try {
      isRetryableGroqError(error);
    } catch (mapped) {
      throw mapped;
    }
    return {
      ...demoMedicalResponse(input, context),
      warning: "Live Groq guidance is temporarily unavailable. Showing a local educational fallback.",
      provider: "demo",
      fallbackUsed: true
    };
  }
}
