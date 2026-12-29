import mongoose from "mongoose";

const touristUserSchema = new mongoose.Schema(
  {
    // System-generated 13-digit unique ID
    touristId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      match: /^\d{13}$/,
    },

    // ---- Basic signup details ----
    fullName: { type: String, required: true, trim: true },
    // Email is used as an alternative login (besides the 13-digit ID).
    // sparse so older accounts without an email don't clash on the index.
    email: {
      type: String,
      lowercase: true,
      trim: true,
      unique: true,
      sparse: true,
    },
    age: { type: Number, min: 0 },
    gender: {
      type: String,
      enum: ["Male", "Female", "Other", "Prefer not to say", ""],
      default: "",
    },
    country: { type: String, required: true, trim: true },
    state: { type: String, trim: true },
    city: { type: String, trim: true },
    address: { type: String, trim: true },

    // ---- Auth ----
    // select:false → never returned unless explicitly requested
    passwordHash: { type: String, required: true, select: false },

    // ---- Registration linkage ----
    registrationCompleted: { type: Boolean, default: false },
    registration: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TouristRegistration",
    },
  },
  { timestamps: true },
);

export default mongoose.model("TouristUser", touristUserSchema);
