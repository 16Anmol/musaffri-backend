import dotenv from "dotenv";
import app from "./app.js";
import connectDB from "./config/db.js";

dotenv.config();

const PORT = process.env.PORT || 5000;

// Start the HTTP server first so the frontend can always reach the API
// (and get a clear error), even if the database isn't connected yet.
app.listen(PORT, () =>
  console.log(`🚀 Server running on http://localhost:${PORT}`),
);

// Then connect to MongoDB. If it fails we keep the server up and log a
// clear, actionable message instead of crashing the whole backend.
connectDB(process.env.MONGODB_URI).catch((err) => {
  console.error("\n⚠️  MongoDB connection FAILED:", err.message);
  console.error("   The API is running, but saving data will fail until this is fixed.");
  console.error("   Common causes:");
  console.error("   1. Your IP isn't allow-listed in Atlas → Network Access.");
  console.error("   2. Wrong password in .env, or special characters not URL-encoded.");
  console.error("   3. MONGODB_URI still has the <db_password> placeholder.\n");
});
