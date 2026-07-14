import { Router } from "express";
import {
  signup,
  login,
  me,
  completeRegistration,
} from "../controllers/touristController.js";
import auth from "../middleware/auth.js";

const router = Router();

// Public
router.post("/signup", signup);
router.post("/login", login);

// Protected
router.get("/me", auth, me);
router.post("/me/registration", auth, completeRegistration);

export default router;
