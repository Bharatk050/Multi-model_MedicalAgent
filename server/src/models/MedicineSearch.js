import mongoose from "mongoose";

const MedicineSearchSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    prescriptionId: { type: mongoose.Schema.Types.ObjectId, ref: "Prescription", index: true },
    query: { type: String, required: true },
    bestValue: Object,
    alternatives: [Object],
    note: String,
    source: { type: String, enum: ["manual", "prescription"], default: "manual" }
  },
  { timestamps: true }
);

export const MedicineSearch = mongoose.model("MedicineSearch", MedicineSearchSchema);
