import mongoose from "mongoose";

const ReminderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    medicine: String,
    dose: String,
    schedule: String,
    startDate: String,
    source: { type: String, enum: ["manual", "ai_otc", "prescription"], default: "manual" },
    sourceMedicineNotes: String,
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export const Reminder = mongoose.model("Reminder", ReminderSchema);
