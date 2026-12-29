import express from "express";
import cors from "cors";
import tripRoutes from "./routes/tripRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import registrationRoutes from "./routes/registrationRoutes.js";
import touristRoutes from "./routes/touristRoutes.js";
import guideRoutes from "./routes/guideRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import passwordResetRoutes from "./routes/passwordResetRoutes.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

// ---- Middleware ----
const origins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim());

app.use(cors({ origin: origins, credentials: true }));
app.use(express.json());

// ---- Health check ----
app.get("/", (req, res) => {
  res.json({ status: "ok", service: "musafir-backend" });
});

// ---- API routes ----
app.use("/api/tourists", touristRoutes);
app.use("/api/guides", guideRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/password-resets", passwordResetRoutes);
app.use("/api/trip-requests", tripRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/registrations", registrationRoutes);

// ---- Errors ----
app.use(notFound);
app.use(errorHandler);

export default app;
