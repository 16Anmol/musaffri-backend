import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Guide from "../models/Guide.js";
import generateCode from "../utils/generateCode.js";

function signToken(guide) {
  return jwt.sign(
    { id: guide._id, code: guide.guideId, role: "guide" },
    process.env.JWT_SECRET || "dev-secret",
    { expiresIn: process.env.JWT_EXPIRES || "7d" },
  );
}

export function publicGuide(g) {
  if (!g) return null;
  return {
    id: g._id,
    guideId: g.guideId,
    fullName: g.fullName,
    email: g.email,
    phone: g.phone,
    cities: g.cities,
    languages: g.languages,
    specializations: g.specializations,
    experienceYears: g.experienceYears,
    bio: g.bio,
    pricePerDay: g.pricePerDay,
    photo: g.photo,
    status: g.status,
    verified: g.verified,
    rejectionReason: g.rejectionReason,
    available: g.available,
    rating: g.rating,
    reviewsCount: g.reviewsCount,
    completedTrips: g.completedTrips,
  };
}

// Admin-only view: adds the ID-proof details (kept out of the public
// shape so tourists never see a guide's ID document).
export function adminGuide(g) {
  if (!g) return null;
  return {
    ...publicGuide(g),
    idProofType: g.idProofType,
    idProofNumber: g.idProofNumber,
    idProofUrl: g.idProofUrl,
    createdAt: g.createdAt,
  };
}

// POST /api/guides/signup
export async function signup(req, res, next) {
  try {
    const {
      fullName,
      email,
      phone,
      password,
      cities,
      languages,
      specializations,
      experienceYears,
      bio,
      pricePerDay,
      idProofType,
      idProofNumber,
      idProofUrl,
      idProofPublicId,
    } = req.body;

    if (!fullName || !email || !phone || !password) {
      return res.status(400).json({
        message: "fullName, email, phone and password are required.",
      });
    }
    if (String(password).length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters." });
    }
    if (!cities || !cities.length) {
      return res
        .status(400)
        .json({ message: "Select at least one city you guide in." });
    }

    const exists = await Guide.findOne({ email: String(email).toLowerCase() });
    if (exists) {
      return res
        .status(409)
        .json({ message: "A guide account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const guideId = await generateCode(Guide, "guideId", 10);

    const guide = await Guide.create({
      guideId,
      fullName,
      email,
      phone,
      passwordHash,
      cities,
      languages: languages || [],
      specializations: specializations || [],
      experienceYears: experienceYears || 0,
      bio,
      pricePerDay,
      idProofType,
      idProofNumber,
      idProofUrl,
      idProofPublicId,
    });

    return res.status(201).json({
      message:
        "Guide account created. Your profile is pending admin verification.",
      guideId: guide.guideId,
      token: signToken(guide),
      guide: publicGuide(guide),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/guides/login  — email OR 10-digit guideId + password
export async function login(req, res, next) {
  try {
    const { email, guideId, password } = req.body;
    if ((!email && !guideId) || !password) {
      return res
        .status(400)
        .json({ message: "Email (or Guide ID) and password are required." });
    }
    const query = email
      ? { email: String(email).toLowerCase() }
      : { guideId: String(guideId) };
    const guide = await Guide.findOne(query).select("+passwordHash");
    if (!guide) {
      return res.status(401).json({ message: "Invalid credentials." });
    }
    const ok = await bcrypt.compare(String(password), guide.passwordHash);
    if (!ok) {
      return res.status(401).json({ message: "Invalid credentials." });
    }
    return res.json({
      message: "Logged in.",
      token: signToken(guide),
      guide: publicGuide(guide),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/guides/me
export async function me(req, res, next) {
  try {
    const guide = await Guide.findById(req.guideId);
    if (!guide) return res.status(404).json({ message: "Guide not found." });
    return res.json({ guide: publicGuide(guide) });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/guides/me/availability  { available: true|false }
export async function setAvailability(req, res, next) {
  try {
    const guide = await Guide.findById(req.guideId);
    if (!guide) return res.status(404).json({ message: "Guide not found." });
    if (guide.status !== "approved") {
      return res.status(403).json({
        message: "You can go online only after admin verification.",
      });
    }
    guide.available = !!req.body.available;
    await guide.save();
    return res.json({ available: guide.available, guide: publicGuide(guide) });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/guides/me  — edit profile fields
export async function updateProfile(req, res, next) {
  try {
    const allowed = [
      "phone",
      "cities",
      "languages",
      "specializations",
      "experienceYears",
      "bio",
      "pricePerDay",
      "photo",
    ];
    const update = {};
    for (const k of allowed) if (req.body[k] !== undefined) update[k] = req.body[k];
    const guide = await Guide.findByIdAndUpdate(req.guideId, update, {
      new: true,
      runValidators: true,
    });
    if (!guide) return res.status(404).json({ message: "Guide not found." });
    return res.json({ guide: publicGuide(guide) });
  } catch (err) {
    next(err);
  }
}
