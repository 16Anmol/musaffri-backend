import { Router } from "express";
import {
  adminLogin,
  listGuides,
  updateGuideStatus,
  listBookings,
  stats,
} from "../controllers/adminController.js";
import {
  listRequests,
  resolveRequest,
} from "../controllers/passwordResetController.js";
import { adminAuth } from "../middleware/auth.js";

const router = Router();

router.post("/login", adminLogin);
router.get("/guides", adminAuth, listGuides);
router.patch("/guides/:id", adminAuth, updateGuideStatus);
router.get("/bookings", adminAuth, listBookings);
router.get("/stats", adminAuth, stats);

// Password reset requests
router.get("/password-resets", adminAuth, listRequests);
router.patch("/password-resets/:id", adminAuth, resolveRequest);

export default router;
