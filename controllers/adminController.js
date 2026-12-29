import jwt from "jsonwebtoken";
import Guide from "../models/Guide.js";
import Booking from "../models/Booking.js";
import TouristUser from "../models/TouristUser.js";
import { publicGuide, adminGuide } from "./guideController.js";

// POST /api/admin/login  — credentials from env
export async function adminLogin(req, res, next) {
  try {
    const { email, password } = req.body;
    const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@musafir.com";
    const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

    if (
      String(email).toLowerCase() !== ADMIN_EMAIL.toLowerCase() ||
      String(password) !== ADMIN_PASSWORD
    ) {
      return res.status(401).json({ message: "Invalid admin credentials." });
    }
    const token = jwt.sign(
      { id: "admin", role: "admin" },
      process.env.JWT_SECRET || "dev-secret",
      { expiresIn: process.env.JWT_EXPIRES || "7d" },
    );
    return res.json({ message: "Admin logged in.", token });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/guides?status=pending
export async function listGuides(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const guides = await Guide.find(filter).sort({ createdAt: -1 });
    return res.json({ count: guides.length, guides: guides.map(adminGuide) });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/guides/:id  { status, rejectionReason }
export async function updateGuideStatus(req, res, next) {
  try {
    const { status, rejectionReason } = req.body;
    if (!["approved", "rejected", "suspended", "pending"].includes(status)) {
      return res.status(400).json({ message: "Invalid status." });
    }
    const update = {
      status,
      verified: status === "approved",
      // Keep a reason for both rejected and suspended (shown to the guide).
      // Approving/reinstating clears it.
      rejectionReason:
        status === "rejected" || status === "suspended"
          ? rejectionReason || ""
          : "",
    };
    // A guide who isn't approved can't stay online.
    if (status !== "approved") update.available = false;

    const guide = await Guide.findByIdAndUpdate(req.params.id, update, {
      new: true,
    });
    if (!guide) return res.status(404).json({ message: "Guide not found." });
    return res.json({ guide: publicGuide(guide) });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/bookings?status=
export async function listBookings(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const bookings = await Booking.find(filter)
      .sort({ createdAt: -1 })
      .populate(
        "acceptedBy",
        "fullName guideId phone email languages specializations experienceYears pricePerDay cities rating",
      )
      .populate("tourist", "fullName touristId email country");
    return res.json({ count: bookings.length, bookings });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/stats
export async function stats(req, res, next) {
  try {
    const [guidesTotal, guidesPending, guidesApproved, tourists, bookingsTotal, bookingsPending, bookingsAccepted] =
      await Promise.all([
        Guide.countDocuments(),
        Guide.countDocuments({ status: "pending" }),
        Guide.countDocuments({ status: "approved" }),
        TouristUser.countDocuments(),
        Booking.countDocuments(),
        Booking.countDocuments({ status: "pending" }),
        Booking.countDocuments({ status: { $in: ["accepted", "confirmed", "completed"] } }),
      ]);
    return res.json({
      guides: { total: guidesTotal, pending: guidesPending, approved: guidesApproved },
      tourists,
      bookings: { total: bookingsTotal, pending: bookingsPending, matched: bookingsAccepted },
    });
  } catch (err) {
    next(err);
  }
}
