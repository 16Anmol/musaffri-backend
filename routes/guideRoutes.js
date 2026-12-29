import { Router } from "express";
import {
  signup,
  login,
  me,
  setAvailability,
  updateProfile,
} from "../controllers/guideController.js";
import { guideAuth } from "../middleware/auth.js";

const router = Router();

router.post("/signup", signup);
router.post("/login", login);
router.get("/me", guideAuth, me);
router.patch("/me", guideAuth, updateProfile);
router.patch("/me/availability", guideAuth, setAvailability);

export default router;
