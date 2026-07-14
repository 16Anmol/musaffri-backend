import mongoose from "mongoose";

const touristRegistrationSchema = new mongoose.Schema(
  {
    // ================= A. Identity & origin =================
    fullName: { type: String, required: true, trim: true }, // as on passport
    nationality: { type: String, required: true, trim: true },
    countryOfResidence: { type: String, trim: true },
    dateOfBirth: { type: String, trim: true }, // ISO date string
    gender: {
      type: String,
      enum: ["Male", "Female", "Other", "Prefer not to say", ""],
      default: "",
    },

    // Derived: is this a foreign national? Set by controller from nationality.
    isForeignNational: { type: Boolean, default: false, index: true },

    // Passport (required for foreign nationals — enforced in controller)
    passportNumber: { type: String, trim: true, uppercase: true },
    passportExpiry: { type: String, trim: true },

    // ================= B. India entry & visa (foreigners) =================
    visa: {
      type: {
        type: String,
        enum: [
          "e-Tourist",
          "Tourist",
          "e-Medical",
          "Medical",
          "Business",
          "OCI",
          "Other",
          "",
        ],
        default: "",
      },
      number: { type: String, trim: true },
      validTill: { type: String, trim: true },
    },
    arrivalDate: { type: String, trim: true },
    departureDate: { type: String, trim: true },
    portOfEntry: { type: String, trim: true },

    // ================= C. Trip intent =================
    cities: { type: [String], default: [] },
    places: { type: [String], default: [] },
    purpose: {
      type: String,
      enum: [
        "Leisure",
        "Pilgrimage",
        "Heritage",
        "Family / roots",
        "Photography",
        "Business",
        "Other",
        "",
      ],
      default: "",
    },
    interests: { type: [String], default: [] },
    days: { type: String, trim: true },
    adults: { type: Number, default: 1, min: 1 },
    children: { type: Number, default: 0, min: 0 },
    budget: { type: String, trim: true },
    guideLanguage: { type: String, required: true, trim: true },

    // ================= D. Logistics & duty of care =================
    needsAccommodation: { type: Boolean, default: false }, // flips Form C duty
    needsTransport: { type: Boolean, default: false },
    dietary: { type: String, trim: true },
    accessibilityNeeds: { type: String, trim: true },
    medicalNotes: { type: String, trim: true }, // sensitive
    emergencyContact: {
      name: { type: String, trim: true },
      phone: { type: String, trim: true },
      relation: { type: String, trim: true },
      country: { type: String, trim: true },
    },
    insurance: {
      hasInsurance: { type: Boolean, default: false },
      policyNumber: { type: String, trim: true },
    },

    // ================= Contact =================
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },

    // ================= E. Consent (required) =================
    consentContact: { type: Boolean, required: true },
    consentDataStorage: { type: Boolean, required: true },
    marketingOptIn: { type: Boolean, default: false },

    // ================= Ops / admin =================
    touristUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TouristUser",
      index: true,
    },
    linkedTripRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TripRequest",
    },
    status: {
      type: String,
      enum: ["new", "verified", "contacted", "confirmed", "completed", "cancelled"],
      default: "new",
      index: true,
    },
    formCFiled: { type: Boolean, default: false }, // admin tracking (Form C / Form III)
    adminNotes: { type: String, trim: true },
  },
  { timestamps: true },
);

export default mongoose.model("TouristRegistration", touristRegistrationSchema);
