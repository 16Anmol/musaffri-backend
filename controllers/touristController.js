import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import TouristUser from "../models/TouristUser.js";
import TouristRegistration from "../models/TouristRegistration.js";
import generateTouristId from "../utils/generateTouristId.js";
import { createOrRefreshBooking } from "./bookingController.js";

const isIndian = (n = "") =>
  ["india", "indian"].includes(n.trim().toLowerCase());

function signToken(user) {
  return jwt.sign(
    { id: user._id, code: user.touristId, role: "tourist" },
    process.env.JWT_SECRET || "dev-secret",
    { expiresIn: process.env.JWT_EXPIRES || "7d" },
  );
}

// Shape a user object safe to send to the client (no passwordHash)
function publicUser(u) {
  return {
    id: u._id,
    touristId: u.touristId,
    fullName: u.fullName,
    email: u.email,
    age: u.age,
    gender: u.gender,
    country: u.country,
    state: u.state,
    city: u.city,
    address: u.address,
    registrationCompleted: u.registrationCompleted,
  };
}

// POST /api/tourists/signup  — phase 1 (basic details + password)
export async function signup(req, res, next) {
  try {
    const { fullName, email, age, gender, country, state, city, address, password } =
      req.body;

    if (!fullName || !email || !country || !password) {
      return res.status(400).json({
        message: "fullName, email, country and password are required.",
      });
    }
    if (String(password).length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters." });
    }

    const normEmail = String(email).toLowerCase().trim();
    const exists = await TouristUser.findOne({ email: normEmail });
    if (exists) {
      return res
        .status(409)
        .json({ message: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const touristId = await generateTouristId();

    const user = await TouristUser.create({
      touristId,
      fullName,
      email: normEmail,
      age,
      gender,
      country,
      state,
      city,
      address,
      passwordHash,
    });

    return res.status(201).json({
      message: "Account created.",
      touristId: user.touristId,
      token: signToken(user),
      tourist: publicUser(user),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/tourists/login  — login with EMAIL or the 13-digit ID + password
export async function login(req, res, next) {
  try {
    const { loginId, touristId, email, password } = req.body;
    const identifier = (loginId || touristId || email || "").trim();
    if (!identifier || !password) {
      return res
        .status(400)
        .json({ message: "Email or Tourist ID and password are required." });
    }
    // If it looks like an email, match on email; otherwise on the ID.
    const query = identifier.includes("@")
      ? { email: identifier.toLowerCase() }
      : { touristId: identifier };
    const user = await TouristUser.findOne(query).select("+passwordHash");
    if (!user) {
      return res
        .status(401)
        .json({ message: "Invalid email/ID or password." });
    }
    const ok = await bcrypt.compare(String(password), user.passwordHash);
    if (!ok) {
      return res.status(401).json({ message: "Invalid email/ID or password." });
    }
    return res.json({
      message: "Logged in.",
      token: signToken(user),
      tourist: publicUser(user),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/tourists/me  (protected)
export async function me(req, res, next) {
  try {
    const user = await TouristUser.findById(req.touristId).populate(
      "registration",
    );
    if (!user) return res.status(404).json({ message: "Account not found." });
    return res.json({
      tourist: publicUser(user),
      registration: user.registration || null,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/tourists/me/registration  (protected) — phase 2 (big details)
export async function completeRegistration(req, res, next) {
  try {
    const user = await TouristUser.findById(req.touristId);
    if (!user) return res.status(404).json({ message: "Account not found." });

    const body = { ...req.body };

    // Consent is mandatory
    if (!body.consentContact || !body.consentDataStorage) {
      return res.status(400).json({
        message:
          "Both contact consent and data-storage consent are required.",
      });
    }
    if (!body.guideLanguage) {
      return res.status(400).json({ message: "guideLanguage is required." });
    }

    // Prefill identity from the account
    body.fullName = body.fullName || user.fullName;
    body.nationality = body.nationality || user.country;
    body.email = body.email || body.email; // email may come from the form
    body.touristUser = user._id;

    const foreign = !isIndian(body.nationality);
    body.isForeignNational = foreign;

    if (foreign) {
      const missing = [];
      if (!body.passportNumber) missing.push("passportNumber");
      if (!body.passportExpiry) missing.push("passportExpiry");
      if (!body.visa?.type) missing.push("visa.type");
      if (!body.arrivalDate) missing.push("arrivalDate");
      if (missing.length) {
        return res.status(400).json({
          message: `Foreign nationals must provide: ${missing.join(", ")}.`,
        });
      }
    }

    // email/phone still required by the registration schema
    if (!body.email || !body.phone) {
      return res
        .status(400)
        .json({ message: "email and phone are required." });
    }

    let registration;
    if (user.registration) {
      // Update existing registration
      registration = await TouristRegistration.findByIdAndUpdate(
        user.registration,
        body,
        { new: true, runValidators: true },
      );
    } else {
      registration = await TouristRegistration.create(body);
      user.registration = registration._id;
    }
    user.registrationCompleted = true;
    await user.save();

    // Broadcast this trip to matching guides (Uber-style open pool).
    let booking = null;
    try {
      booking = await createOrRefreshBooking(user, registration);
    } catch (e) {
      console.error("Booking broadcast failed:", e.message);
    }

    return res.status(201).json({
      message: "Registration completed. Finding a guide for your trip.",
      touristId: user.touristId,
      data: registration,
      bookingId: booking?._id || null,
    });
  } catch (err) {
    next(err);
  }
}
