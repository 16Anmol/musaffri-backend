import mongoose from "mongoose";

export default async function connectDB(uri) {
  if (!uri) {
    throw new Error("MONGODB_URI is not set. Copy .env.example to .env.");
  }
  mongoose.set("strictQuery", true);
  // Fail fast (8s) instead of buffering DB calls for a long time, so
  // API requests return a clear error if Atlas is unreachable.
  mongoose.set("bufferTimeoutMS", 8000);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  console.log(`✅ MongoDB connected: ${mongoose.connection.host}`);
}
