import { Router } from "express";
import {
  myBooking,
  guideRequests,
  acceptBooking,
  declineBooking,
  guideAcceptedTrips,
  completeBooking,
  getMessages,
  postMessage,
} from "../controllers/bookingController.js";
import { touristAuth, guideAuth, partyAuth } from "../middleware/auth.js";

const router = Router();

// Tourist
router.get("/my", touristAuth, myBooking);

// Guide
router.get("/guide/requests", guideAuth, guideRequests);
router.get("/guide/accepted", guideAuth, guideAcceptedTrips);
router.post("/:id/accept", guideAuth, acceptBooking);
router.post("/:id/decline", guideAuth, declineBooking);
router.patch("/:id/complete", guideAuth, completeBooking);

// Chat (tourist <-> matched guide)
router.get("/:id/messages", partyAuth, getMessages);
router.post("/:id/messages", partyAuth, postMessage);

export default router;
