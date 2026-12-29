import mongoose from "mongoose";

// A booking is one tourist trip-request broadcast to guides.
// Flow: pending (open pool, visible to matching city guides)
//   -> accepted (a guide grabbed it)  -> confirmed/completed/cancelled.
const bookingSchema = new mongoose.Schema(
  {
    tourist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TouristUser",
      required: true,
      index: true,
    },
    registration: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TouristRegistration",
    },

    // ---- Snapshot of trip info (so guides see it without extra lookups) ----
    touristName: { type: String, trim: true },
    city: { type: String, trim: true, index: true },
    places: { type: [String], default: [] },
    startDate: { type: String, trim: true },
    days: { type: String, trim: true },
    language: { type: String, trim: true },
    travellers: { type: String, trim: true },
    isForeignNational: { type: Boolean, default: false },
    budget: { type: String, trim: true },
    notes: { type: String, trim: true },

    // ---- Matching (open-pool, Uber-style) ----
    declinedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "Guide" }],
    acceptedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Guide", index: true },
    acceptedAt: { type: Date },

    status: {
      type: String,
      enum: ["pending", "accepted", "confirmed", "completed", "cancelled"],
      default: "pending",
      index: true,
    },
  },
  { timestamps: true },
);

export default mongoose.model("Booking", bookingSchema);
