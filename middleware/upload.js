import multer from "multer";

// Keep the file in memory (we stream it straight to Cloudinary).
const storage = multer.memoryStorage();

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/heic", "application/pdf"];

export const uploadSingle = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only JPG, PNG, WEBP images or PDF files are allowed."));
  },
}).single("file");
