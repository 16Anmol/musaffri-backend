import { Router } from "express";
import {
  createRegistration,
  listRegistrations,
  getRegistration,
  updateRegistration,
} from "../controllers/registrationController.js";

const router = Router();

router.post("/", createRegistration);
router.get("/", listRegistrations);
router.get("/:id", getRegistration);
router.patch("/:id", updateRegistration);

export default router;
