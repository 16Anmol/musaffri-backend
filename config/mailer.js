import nodemailer from "nodemailer";

// Lazy transporter (env may load after import). Configured from:
//   EMAIL_USER, EMAIL_PASS  (Gmail: use an App Password, 2FA on)
//   EMAIL_HOST (default smtp.gmail.com), EMAIL_PORT (default 465)
//   EMAIL_FROM (default "Musaffir <EMAIL_USER>")
let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!isMailConfigured()) return null;
  const port = Number(process.env.EMAIL_PORT) || 465;
  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || "smtp.gmail.com",
    port,
    secure: port === 465, // true for 465, false for 587
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
  return transporter;
}

export function isMailConfigured() {
  return !!(process.env.EMAIL_USER && process.env.EMAIL_PASS);
}

export async function sendMail({ to, subject, text, html }) {
  const t = getTransporter();
  if (!t) throw new Error("Email is not configured on the server.");
  return t.sendMail({
    from: process.env.EMAIL_FROM || `Musaffir <${process.env.EMAIL_USER}>`,
    to,
    subject,
    text,
    html,
  });
}
