import express from "express";
import cors from "cors";
import tripRoutes from "./routes/tripRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import registrationRoutes from "./routes/registrationRoutes.js";
import touristRoutes from "./routes/touristRoutes.js";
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
app.use("/api/trip-requests", tripRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/registrations", registrationRoutes);

// ---- Errors ----
app.use(notFound);
app.use(errorHandler);

export default app;
