import bcrypt from "bcryptjs";
import PasswordResetRequest from "../models/PasswordResetRequest.js";
import TouristUser from "../models/TouristUser.js";
import Guide from "../models/Guide.js";
import { isMailConfigured, sendMail } from "../config/mailer.js";

// Random, readable temporary password (no ambiguous chars).
function genTempPassword(len = 10) {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  let s = "";
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

async function setUserPassword(role, userId, plain) {
  const passwordHash = await bcrypt.hash(plain, 10);
  if (role === "tourist") {
    await TouristUser.findByIdAndUpdate(userId, { passwordHash });
  } else {
    await Guide.findByIdAndUpdate(userId, { passwordHash });
  }
}

function resetEmail(name, role, tempPassword) {
  const loginHint =
    role === "guide"
      ? "Log in at the guide login page with your email and this password."
      : "Log in with your email (or Tourist ID) and this password.";
  return {
    subject: "Your Musaffir password has been reset",
    text: `Hi ${name},\n\nYour Musaffir password has been reset.\n\nTemporary password: ${tempPassword}\n\n${loginHint}\nFor your security, please change it after logging in.\n\n— Team Musaffir`,
    html: `<div style="font-family:Arial,sans-serif;color:#4a2f16">
      <h2 style="color:#bd5e1a">Musaffir — password reset</h2>
      <p>Hi ${name},</p>
      <p>Your Musaffir password has been reset. Use this temporary password to log in:</p>
      <p style="font-size:20px;font-weight:bold;letter-spacing:1px;background:#fbe9d7;padding:10px 16px;border-radius:8px;display:inline-block">${tempPassword}</p>
      <p>${loginHint}</p>
      <p style="color:#96754f;font-size:13px">For your security, please change it after logging in.</p>
      <p>— Team Musaffir</p>
    </div>`,
  };
}

// POST /api/password-resets  (public) — user forgot their password
export async function createRequest(req, res, next) {
  try {
    const { role, name, email } = req.body;
    if (!role || !name || !email) {
      return res.status(400).json({ message: "role, name and email are required." });
    }
    if (!["tourist", "guide"].includes(role)) {
      return res.status(400).json({ message: "Invalid role." });
    }
    const normEmail = String(email).toLowerCase().trim();

    // Match an existing account by email.
    let matchedUserId = null;
    if (role === "tourist") {
      const u = await TouristUser.findOne({ email: normEmail });
      if (u) matchedUserId = u._id;
    } else {
      const g = await Guide.findOne({ email: normEmail });
      if (g) matchedUserId = g._id;
    }
    const matched = !!matchedUserId;

    // Auto-reset + email, only if we have an account AND mail is configured.
    if (matched && isMailConfigured()) {
      const temp = genTempPassword();
      try {
        await sendMail({ to: normEmail, ...resetEmail(name, role, temp) });
      } catch (e) {
        // Email failed — fall back to an admin-handled request, don't change pw.
        console.error("Reset email failed:", e.message);
        await PasswordResetRequest.create({ role, name, email: normEmail, matched, matchedUserId });
        return res.status(201).json({
          message: "Request received. Our admin will email you a new password shortly.",
        });
      }
      // Email sent — now apply the new password and log it as resolved.
      await setUserPassword(role, matchedUserId, temp);
      await PasswordResetRequest.create({
        role, name, email: normEmail, matched, matchedUserId,
        status: "resolved", resolvedAt: new Date(),
      });
      return res.status(201).json({
        message: "A new password has been emailed to you. Check your inbox (and spam).",
      });
    }

    // No match, or mail not configured → store a pending request for admin.
    await PasswordResetRequest.create({ role, name, email: normEmail, matched, matchedUserId });
    return res.status(201).json({
      message:
        "Request received. If this email is registered, you'll get a new password shortly.",
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admin/password-resets?status=pending  (admin)
export async function listRequests(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const requests = await PasswordResetRequest.find(filter).sort({ createdAt: -1 });
    return res.json({ count: requests.length, requests });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admin/password-resets/:id  (admin)
// { newPassword } to reset + (email if configured) + resolve, or { dismiss:true }.
export async function resolveRequest(req, res, next) {
  try {
    const { newPassword, dismiss } = req.body;
    const reqDoc = await PasswordResetRequest.findById(req.params.id);
    if (!reqDoc) return res.status(404).json({ message: "Request not found." });

    if (dismiss) {
      reqDoc.status = "dismissed";
      reqDoc.resolvedAt = new Date();
      await reqDoc.save();
      return res.json({ message: "Request dismissed.", request: reqDoc });
    }

    if (!newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters." });
    }
    if (!reqDoc.matchedUserId) {
      return res.status(400).json({
        message:
          "No account matches this email, so the password can't be reset automatically. Dismiss it and contact the user.",
      });
    }

    await setUserPassword(reqDoc.role, reqDoc.matchedUserId, String(newPassword));

    // Try to email it automatically; tell admin if they must send it manually.
    let emailed = false;
    if (isMailConfigured()) {
      try {
        await sendMail({ to: reqDoc.email, ...resetEmail(reqDoc.name, reqDoc.role, String(newPassword)) });
        emailed = true;
      } catch (e) {
        console.error("Admin reset email failed:", e.message);
      }
    }

    reqDoc.status = "resolved";
    reqDoc.resolvedAt = new Date();
    await reqDoc.save();

    return res.json({
      message: emailed
        ? "Password updated and emailed to the user."
        : "Password updated. Email isn't configured, so send the new password to the user manually.",
      emailed,
      request: reqDoc,
    });
  } catch (err) {
    next(err);
  }
}
