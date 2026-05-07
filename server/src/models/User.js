import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    profileEncrypted: String,
    consentAcceptedAt: Date
  },
  { timestamps: true }
);

export const User = mongoose.model("User", UserSchema);
