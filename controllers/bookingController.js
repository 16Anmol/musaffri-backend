import Booking from "../models/Booking.js";
import Guide from "../models/Guide.js";
import Message from "../models/Message.js";
import { publicGuide } from "./guideController.js";

// Build a fresh booking snapshot from a tourist + their registration.
// Called by touristController after a trip is submitted. Keeps one open
// booking per tourist registration (re-submitting updates it).
export async function createOrRefreshBooking(user, reg) {
  const snapshot = {
    tourist: user._id,
    registration: reg._id,
    touristName: user.fullName,
    city: reg.cities?.[0] || "",
    places: reg.places || [],
    startDate: reg.startDate || reg.arrivalDate || "",
    days: reg.days || "",
    language: reg.guideLanguage || "",
    travellers: `${reg.adults || 1} adults${reg.children ? `, ${reg.children} children` : ""}`,
    isForeignNational: !!reg.isForeignNational,
    budget: reg.budget || "",
    notes: reg.notes || "",
  };

  // If an active (pending/accepted) booking already exists for this
  // registration, refresh its snapshot instead of creating a duplicate.
  const existing = await Booking.findOne({
    registration: reg._id,
    status: { $in: ["pending", "accepted", "confirmed"] },
  });

  if (existing) {
    if (existing.status === "pending") {
      Object.assign(existing, snapshot);
      await existing.save();
    }
    return existing;
  }
  return Booking.create(snapshot);
}

// GET /api/bookings/my  (tourist) — their latest booking + the guide
export async function myBooking(req, res, next) {
  try {
    const booking = await Booking.findOne({ tourist: req.touristId })
      .sort({ createdAt: -1 })
      .populate("acceptedBy");
    if (!booking) return res.json({ booking: null });
    const obj = booking.toObject();
    obj.guide = booking.acceptedBy ? publicGuide(booking.acceptedBy) : null;
    delete obj.acceptedBy;
    delete obj.declinedBy;
    return res.json({ booking: obj });
  } catch (err) {
    next(err);
  }
}

// ---------- GUIDE SIDE ----------

// GET /api/bookings/guide/requests  — open pool for this guide
// (pending, in a city this guide serves, not already declined by them).
export async function guideRequests(req, res, next) {
  try {
    const guide = await Guide.findById(req.guideId);
    if (!guide) return res.status(404).json({ message: "Guide not found." });
    if (guide.status !== "approved") {
      return res.json({ requests: [], note: "Awaiting admin verification." });
    }
    const requests = await Booking.find({
      status: "pending",
      city: { $in: guide.cities.length ? guide.cities : ["__none__"] },
      declinedBy: { $ne: guide._id },
    }).sort({ createdAt: -1 });
    return res.json({ count: requests.length, requests });
  } catch (err) {
    next(err);
  }
}

// POST /api/bookings/:id/accept  (guide) — atomic grab
export async function acceptBooking(req, res, next) {
  try {
    const guide = await Guide.findById(req.guideId);
    if (!guide || guide.status !== "approved") {
      return res
        .status(403)
        .json({ message: "Only verified guides can accept bookings." });
    }
    // Atomic: only succeeds if still pending (first guide wins).
    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, status: "pending" },
      { status: "accepted", acceptedBy: guide._id, acceptedAt: new Date() },
      { new: true },
    );
    if (!booking) {
      return res.status(409).json({
        message: "This request was just taken by another guide.",
      });
    }
    return res.json({ message: "Booking accepted.", booking });
  } catch (err) {
    next(err);
  }
}

// POST /api/bookings/:id/decline  (guide) — hide from this guide
export async function declineBooking(req, res, next) {
  try {
    await Booking.findByIdAndUpdate(req.params.id, {
      $addToSet: { declinedBy: req.guideId },
    });
    return res.json({ message: "Request dismissed." });
  } catch (err) {
    next(err);
  }
}

// GET /api/bookings/guide/accepted  — this guide's confirmed trips
export async function guideAcceptedTrips(req, res, next) {
  try {
    const trips = await Booking.find({
      acceptedBy: req.guideId,
      status: { $in: ["accepted", "confirmed", "completed"] },
    })
      .sort({ acceptedAt: -1 })
      .populate("tourist", "fullName touristId");
    return res.json({ count: trips.length, trips });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/bookings/:id/complete  (guide) — mark trip done
export async function completeBooking(req, res, next) {
  try {
    const booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, acceptedBy: req.guideId, status: { $in: ["accepted", "confirmed"] } },
      { status: "completed" },
      { new: true },
    );
    if (!booking) return res.status(404).json({ message: "Trip not found." });
    await Guide.findByIdAndUpdate(req.guideId, { $inc: { completedTrips: 1 } });
    return res.json({ message: "Trip marked complete.", booking });
  } catch (err) {
    next(err);
  }
}

// ---------- CHAT (tourist <-> matched guide) ----------

// Confirm the requester is a party to this booking and chat is open.
async function loadChatBooking(req) {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return { status: 404, message: "Booking not found." };
  if (!booking.acceptedBy) {
    return { status: 403, message: "Chat opens once a guide accepts your trip." };
  }
  const { role, id } = req.party;
  const isTourist = role === "tourist" && String(booking.tourist) === String(id);
  const isGuide = role === "guide" && String(booking.acceptedBy) === String(id);
  if (!isTourist && !isGuide) {
    return { status: 403, message: "You're not part of this booking." };
  }
  return { booking };
}

// GET /api/bookings/:id/messages
export async function getMessages(req, res, next) {
  try {
    const r = await loadChatBooking(req);
    if (r.status) return res.status(r.status).json({ message: r.message });
    const messages = await Message.find({ booking: r.booking._id }).sort({
      createdAt: 1,
    });
    return res.json({ messages, you: req.party.role });
  } catch (err) {
    next(err);
  }
}

// POST /api/bookings/:id/messages  { text }
export async function postMessage(req, res, next) {
  try {
    const text = (req.body.text || "").trim();
    if (!text) return res.status(400).json({ message: "Message is empty." });
    const r = await loadChatBooking(req);
    if (r.status) return res.status(r.status).json({ message: r.message });
    const msg = await Message.create({
      booking: r.booking._id,
      senderRole: req.party.role,
      text,
    });
    return res.status(201).json({ data: msg });
  } catch (err) {
    next(err);
  }
}
