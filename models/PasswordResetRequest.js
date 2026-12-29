import mongoose from "mongoose";

// A "forgot password" request. The user submits their name + registered
// email; admin sees it, sets a new password, and emails it manually.
const passwordResetSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["tourist", "guide"], required: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },

    // Whether an account with this email actually exists (set on create)
    matched: { type: Boolean, default: false },
    matchedUserId: { type: mongoose.Schema.Types.ObjectId },

    status: {
      type: String,
      enum: ["pending", "resolved", "dismissed"],
      default: "pending",
      index: true,
    },
    resolvedAt: { type: Date },
  },
  { timestamps: true },
);

export default mongoose.model("PasswordResetRequest", passwordResetSchema);
