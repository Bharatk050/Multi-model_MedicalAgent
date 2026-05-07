import mongoose from "mongoose";

const ConsultationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    input: { type: String, required: true },
    language: { type: String, default: "en" },
    response: { type: Object, required: true },
    citations: [Object],
    encryptedContext: String
  },
  { timestamps: true }
);

export const Consultation = mongoose.model("Consultation", ConsultationSchema);
