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
