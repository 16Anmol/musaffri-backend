import { Router } from "express";
import { uploadSingle } from "../middleware/upload.js";
import { uploadIdProof } from "../controllers/uploadController.js";

const router = Router();

// Public: a guide uploads their ID proof during signup (before they
// have an account/token). Multer errors are turned into 400s.
router.post("/id-proof", (req, res) => {
  uploadSingle(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message });
    uploadIdProof(req, res);
  });
});

export default router;
