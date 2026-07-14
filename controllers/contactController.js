import Contact from "../models/Contact.js";

// POST /api/contact
export async function createContact(req, res, next) {
  try {
    const { name, email, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({
        message: "Name, email and message are required.",
      });
    }
    const contact = await Contact.create(req.body);
    return res.status(201).json({
      message: "Message received. We'll get back to you within 24 hours.",
      data: contact,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/contact  (admin)
export async function listContacts(req, res, next) {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const contacts = await Contact.find(filter).sort({ createdAt: -1 });
    return res.json({ count: contacts.length, data: contacts });
  } catch (err) {
    next(err);
  }
}
