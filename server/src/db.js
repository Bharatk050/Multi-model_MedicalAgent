import mongoose from "mongoose";
import dns from "dns";
import { config } from "./config.js";

let dbConnected = false;

export function isDbConnected() {
  return dbConnected && mongoose.connection.readyState === 1;
}

export async function connectDb() {
  if (!config.mongoUri) {
    console.warn("MONGODB_URI is not set. Running with in-memory demo storage disabled for persistence.");
    return false;
  }
  const dnsServers = config.mongoDnsServers.split(",").map((server) => server.trim()).filter(Boolean);
  if (dnsServers.length) dns.setServers(dnsServers);
  try {
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10000 });
    dbConnected = true;
    console.log("MongoDB connected");
  } catch (error) {
    dbConnected = false;
    console.error(`MongoDB connection failed: ${error.message}`);
    console.error("Check MONGODB_URI in server/.env. If using MongoDB Atlas, use a mongodb+srv:// cluster URI and allow this IP in Network Access.");
    throw error;
  }
  return true;
}
