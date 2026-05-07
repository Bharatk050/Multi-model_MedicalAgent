import { ActivityLog } from "../models/ActivityLog.js";
import { memory, nowDoc, usingMemoryDb } from "./memoryStore.js";

export async function logActivity(userId, type, metadata = {}, entityId = "") {
  const payload = { userId, type, metadata, entityId: entityId?.toString?.() || entityId || "" };
  if (usingMemoryDb()) {
    const saved = nowDoc(payload);
    memory.activityLogs.push(saved);
    return saved;
  }
  return ActivityLog.create(payload);
}
