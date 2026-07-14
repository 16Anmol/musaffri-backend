import TripRequest from "../models/TripRequest.js";

// POST /api/trip-requests
export async function createTripRequest(req, res, next) {
  try {
    const { city, language, nationality, name, phone } = req.body;

    if (!city || !language || !nationality || !name || !phone) {
      return res.status(400).json({
        message:
          "Missing required fields: city, language, nationality, name and phone are required.",
      });
    }

    const trip = await TripRequest.create({ ...req.body, touristUser: req.touristId });
    return res.status(201).json({
      message: "Trip request received. We'll match you with a guide soon.",
      data: trip,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/trip-requests?status=new  (admin)
export async function listTripRequests(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.city) filter.city = req.query.city;

    const trips = await TripRequest.find(filter).sort({ createdAt: -1 });
    return res.json({ count: trips.length, data: trips });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/trip-requests/:id  (admin — update status / assign guide)
export async function updateTripRequest(req, res, next) {
  try {
    const { status, assignedGuide } = req.body;
    const update = {};
    if (status) update.status = status;
    if (assignedGuide !== undefined) update.assignedGuide = assignedGuide;

    const trip = await TripRequest.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!trip) return res.status(404).json({ message: "Trip request not found." });
    return res.json({ data: trip });
  } catch (err) {
    next(err);
  }
}
