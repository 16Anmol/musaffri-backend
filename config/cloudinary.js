import { v2 as cloudinary } from "cloudinary";

// Apply config from env LAZILY. The env vars may not be loaded yet when
// this module is first imported (dotenv runs at server start), so we
// (re)read them the first time Cloudinary is actually used.
function applyConfig() {
  if (cloudinary.config().cloud_name) return; // already configured
  if (process.env.CLOUDINARY_URL) return; // SDK reads CLOUDINARY_URL itself
  if (process.env.CLOUDINARY_CLOUD_NAME) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
  }
}

export function isConfigured() {
  applyConfig();
  if (process.env.CLOUDINARY_URL) return true;
  const c = cloudinary.config();
  return !!(c.cloud_name && c.api_key && c.api_secret);
}

// Upload a file buffer to Cloudinary. resource_type "auto" handles both
// images and PDFs.
export function uploadBuffer(buffer, { folder = "musafir", filename } = {}) {
  applyConfig();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "auto", public_id: filename, overwrite: true },
      (err, result) => (err ? reject(err) : resolve(result)),
    );
    stream.end(buffer);
  });
}

export default cloudinary;
