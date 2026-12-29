import { Router } from "express";
import { createRequest } from "../controllers/passwordResetController.js";

const router = Router();
router.post("/", createRequest); // public
export default router;
