import mongoose from "mongoose";

// A guide is the "driver" side of the marketplace. They self-register,
// wait for admin verification, then go online and accept booking
// requests broadcast for the cities they serve.
const guideSchema = new mongoose.Schema(
  {
    // System-generated 10-digit login ID
    guideId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      match: /^\d{10}$/,
    },

    // ---- Profile ----
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true, select: false },

    cities: { type: [String], default: [] }, // cities they guide in
    languages: { type: [String], default: [] },
    specializations: { type: [String], default: [] },
    experienceYears: { type: Number, default: 0, min: 0 },
    bio: { type: String, trim: true },
    pricePerDay: { type: Number, min: 0 },
    photo: { type: String, trim: true },

    // ---- Verification (admin-controlled) ----
    idProofType: { type: String, trim: true }, // Aadhaar / Passport / Guide License
    idProofNumber: { type: String, trim: true },
    idProofUrl: { type: String, trim: true }, // Cloudinary URL of the uploaded photo/PDF
    idProofPublicId: { type: String, trim: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "suspended"],
      default: "pending",
      index: true,
    },
    verified: { type: Boolean, default: false },
    rejectionReason: { type: String, trim: true },

    // ---- Live availability (online/offline, like a driver) ----
    available: { type: Boolean, default: false },

    // ---- Reputation ----
    rating: { type: Number, default: 0 },
    reviewsCount: { type: Number, default: 0 },
    completedTrips: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export default mongoose.model("Guide", guideSchema);
