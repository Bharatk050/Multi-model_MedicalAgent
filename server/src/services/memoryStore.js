import { nanoid } from "nanoid";
import { config } from "../config.js";

export const memory = {
  users: [],
  consultations: [],
  reminders: [],
  prescriptions: [],
  medicineSearches: [],
  activityLogs: []
};

export function usingMemoryDb() {
  return !config.mongoUri;
}

export function nowDoc(doc) {
  const date = new Date();
  return { _id: nanoid(), createdAt: date, updatedAt: date, ...doc };
}
