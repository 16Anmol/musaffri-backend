import jwt from "jsonwebtoken";

function verify(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET || "dev-secret");
  } catch {
    return null;
  }
}

// Tourist routes. Accepts tokens with role "tourist" and also older
// tourist tokens that were issued without a role field.
export function touristAuth(req, res, next) {
  const p = verify(req);
  if (!p || (p.role && p.role !== "tourist")) {
    return res.status(401).json({ message: "Authentication required." });
  }
  req.touristId = p.id;
  req.touristCode = p.code;
  req.role = "tourist";
  next();
}

// Guide routes.
export function guideAuth(req, res, next) {
  const p = verify(req);
  if (!p || p.role !== "guide") {
    return res.status(401).json({ message: "Guide authentication required." });
  }
  req.guideId = p.id;
  req.guideCode = p.code;
  req.role = "guide";
  next();
}

// Routes open to BOTH tourist and guide (e.g. booking chat). Sets
// req.party = { role, id } for the controller to check membership.
export function partyAuth(req, res, next) {
  const p = verify(req);
  if (!p || !["tourist", "guide"].includes(p.role)) {
    return res.status(401).json({ message: "Authentication required." });
  }
  req.party = { role: p.role, id: p.id };
  next();
}

// Admin routes.
export function adminAuth(req, res, next) {
  const p = verify(req);
  if (!p || p.role !== "admin") {
    return res.status(401).json({ message: "Admin authentication required." });
  }
  req.role = "admin";
  next();
}

// Default export keeps existing `import auth from "../middleware/auth.js"`
// working (tourist routes).
export default touristAuth;
