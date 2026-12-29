import mongoose from "mongoose";

// A chat message tied to one booking. Only the booking's tourist and
// its accepted guide can read/post (enforced in the controller).
const messageSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      index: true,
    },
    senderRole: {
      type: String,
      enum: ["tourist", "guide"],
      required: true,
    },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);

export default mongoose.model("Message", messageSchema);
