import { GoogleGenerativeAI } from "@google/generative-ai";
import { config } from "../config.js";
import { isDbConnected } from "../db.js";

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`${label} timed out`)), ms))
  ]);
}

export async function getServiceStatus() {
  const status = {
    mongoConfigured: Boolean(config.mongoUri),
    mongoConnected: isDbConnected(),
    geminiConfigured: Boolean(config.geminiApiKey),
    geminiReachable: false,
    geminiModel: config.geminiModel,
    groqConfigured: Boolean(config.groqApiKey),
    groqModel: config.groqModel
  };

  if (!config.geminiApiKey) return status;

  try {
    const model = new GoogleGenerativeAI(config.geminiApiKey).getGenerativeModel({ model: config.geminiModel });
    await withTimeout(model.generateContent("Return ok"), 8000, "Gemini check");
    status.geminiReachable = true;
  } catch (error) {
    status.geminiError = error.message;
  }

  return status;
}
