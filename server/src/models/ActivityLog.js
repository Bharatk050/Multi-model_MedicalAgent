import mongoose from "mongoose";

const ActivityLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    type: { type: String, required: true, index: true },
    entityId: String,
    metadata: Object
  },
  { timestamps: true }
);

export const ActivityLog = mongoose.model("ActivityLog", ActivityLogSchema);
