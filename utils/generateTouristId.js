import TouristUser from "../models/TouristUser.js";

// Generates a unique 13-digit numeric ID (first digit 1-9 so it's
// always 13 digits). Retries a few times on the rare collision.
export default async function generateTouristId() {
  for (let attempt = 0; attempt < 10; attempt++) {
    const first = Math.floor(Math.random() * 9) + 1; // 1..9
    let rest = "";
    for (let k = 0; k < 12; k++) rest += Math.floor(Math.random() * 10);
    const id = `${first}${rest}`;
    const exists = await TouristUser.exists({ touristId: id });
    if (!exists) return id;
  }
  throw new Error("Could not generate a unique tourist ID. Please try again.");
}
