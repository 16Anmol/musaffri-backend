import { Router } from "express";
import {
  createTripRequest,
  listTripRequests,
  updateTripRequest,
} from "../controllers/tripController.js";
import auth from "../middleware/auth.js";

const router = Router();

router.post("/", auth, createTripRequest);
router.get("/", listTripRequests);
router.patch("/:id", updateTripRequest);

export default router;
