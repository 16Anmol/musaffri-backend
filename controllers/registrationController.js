import TouristRegistration from "../models/TouristRegistration.js";

const isIndian = (nationality = "") =>
  ["india", "indian"].includes(nationality.trim().toLowerCase());

// POST /api/registrations
export async function createRegistration(req, res, next) {
  try {
    const body = { ...req.body };
    const { fullName, nationality, guideLanguage, email, phone } = body;

    // Base required fields
    if (!fullName || !nationality || !guideLanguage || !email || !phone) {
      return res.status(400).json({
        message:
          "fullName, nationality, guideLanguage, email and phone are required.",
      });
    }

    // Consent must be explicitly granted
    if (!body.consentContact || !body.consentDataStorage) {
      return res.status(400).json({
        message:
          "Both contact consent and data-storage consent are required to register.",
      });
    }

    // Derive foreign-national flag from nationality
    const foreign = !isIndian(nationality);
    body.isForeignNational = foreign;

    // Foreign nationals must provide passport + visa + arrival details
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

    const reg = await TouristRegistration.create(body);
    return res.status(201).json({
      message: foreign
        ? "Registration received. We'll verify your passport and visa details and confirm your guide."
        : "Registration received. We'll confirm your guide shortly.",
      data: reg,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/registrations?status=&foreign=true
export async function listRegistrations(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.foreign) filter.isForeignNational = req.query.foreign === "true";
    const regs = await TouristRegistration.find(filter).sort({ createdAt: -1 });
    return res.json({ count: regs.length, data: regs });
  } catch (err) {
    next(err);
  }
}

// GET /api/registrations/:id
export async function getRegistration(req, res, next) {
  try {
    const reg = await TouristRegistration.findById(req.params.id).populate(
      "linkedTripRequest",
    );
    if (!reg) return res.status(404).json({ message: "Registration not found." });
    return res.json({ data: reg });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/registrations/:id  (admin — status, Form C flag, notes)
export async function updateRegistration(req, res, next) {
  try {
    const allowed = ["status", "formCFiled", "adminNotes"];
    const update = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) update[key] = req.body[key];
    }
    const reg = await TouristRegistration.findByIdAndUpdate(
      req.params.id,
      update,
      { new: true, runValidators: true },
    );
    if (!reg) return res.status(404).json({ message: "Registration not found." });
    return res.json({ data: reg });
  } catch (err) {
    next(err);
  }
}
