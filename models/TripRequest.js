import mongoose from "mongoose";

const tripRequestSchema = new mongoose.Schema(
  {
    // ---- Destination ----
    city: { type: String, required: true, trim: true },
    places: { type: [String], default: [] },

    // ---- Trip details ----
    startDate: { type: String, trim: true }, // ISO date string from the form
    days: { type: String, trim: true }, // e.g. "3" or "7+"
    adults: { type: Number, default: 1, min: 1 },
    children: { type: Number, default: 0, min: 0 },
    groupType: { type: String, trim: true }, // Solo / Couple / Family ...

    // ---- Guide & preferences ----
    language: { type: String, required: true, trim: true },
    nationality: { type: String, required: true, trim: true },
    interests: { type: [String], default: [] },
    addOns: {
      transport: { type: Boolean, default: false },
      accommodation: { type: Boolean, default: false },
      vegOnly: { type: Boolean, default: false },
      accessibility: { type: Boolean, default: false },
    },
    budget: { type: String, trim: true },

    // ---- Contact ----
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    contactMethod: {
      type: String,
      enum: ["WhatsApp", "Phone call", "Email"],
      default: "WhatsApp",
    },
    notes: { type: String, trim: true },

    // ---- Ops / admin ----
    touristUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TouristUser",
      index: true,
    },
    status: {
      type: String,
      enum: ["new", "contacted", "assigned", "completed", "cancelled"],
      default: "new",
      index: true,
    },
    assignedGuide: { type: String, trim: true },
  },
  { timestamps: true },
);

export default mongoose.model("TripRequest", tripRequestSchema);
