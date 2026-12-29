// Generic unique numeric-code generator.
// Used for Guide IDs (and reusable for any model/field).
export default async function generateCode(Model, field, digits = 10) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const first = Math.floor(Math.random() * 9) + 1; // 1..9 (keeps length fixed)
    let rest = "";
    for (let k = 0; k < digits - 1; k++) rest += Math.floor(Math.random() * 10);
    const code = `${first}${rest}`;
    const exists = await Model.exists({ [field]: code });
    if (!exists) return code;
  }
  throw new Error("Could not generate a unique code. Please try again.");
}
