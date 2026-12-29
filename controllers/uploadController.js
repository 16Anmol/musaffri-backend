import { isConfigured, uploadBuffer } from "../config/cloudinary.js";

// POST /api/uploads/id-proof  (multipart, field "file")
export async function uploadIdProof(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: "No file received. Attach a photo or PDF." });
  }
  if (!isConfigured()) {
    return res.status(503).json({
      message:
        "File storage isn't configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in the backend .env.",
    });
  }
  try {
    const result = await uploadBuffer(req.file.buffer, { folder: "musafir/id-proofs" });
    return res.status(201).json({
      url: result.secure_url,
      publicId: result.public_id,
      format: result.format,
      resourceType: result.resource_type,
    });
  } catch (err) {
    return res.status(502).json({ message: `Upload failed: ${err.message}` });
  }
}
