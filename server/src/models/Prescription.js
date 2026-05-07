import mongoose from "mongoose";

const PrescriptionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    medicines: [Object],
    doctorInstructions: [String],
    rawText: String,
    uncertainties: [String],
    safetyWarnings: [String],
    file: {
      originalName: String,
      mimeType: String,
      size: Number
    },
    extractionModel: String,
    disclaimer: String
  },
  { timestamps: true }
);

export const Prescription = mongoose.model("Prescription", PrescriptionSchema);
