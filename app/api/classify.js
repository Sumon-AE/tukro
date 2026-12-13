// Fabric type, colour, piece size and grade from a photo.
// Interim: Gemini vision restricted to our 19 fabric types from the Mirpur price list.
// Day 3: replaced by our own model trained on the team's photos; this stays as the fallback.
import { gemini, inlineData, handler } from "./_gemini.js";
import { fabrics } from "../src/data/fabrics.js";

const ids = fabrics.map(f => f.id);
const list = fabrics.map(f => `${f.id} = ${f.en} (${f.bn})`).join("; ");

export default handler(async ({ image }) => gemini([
  { text: `You are helping a garment-scrap (jhut) trader in Bangladesh. Look at the fabric in the photo.
Choose the fabric type ONLY from this list: ${list}.
size: "than" for a roll or long uncut length, "large" for big cut pieces, "small" for small offcuts/scraps.
grade: "A" clean, uniform, usable pieces; "B" some mixing or small defects; "C" very mixed, dirty or tiny scraps.
color: the main colour in Bangla (e.g. সাদা, নীল, কালো, লাল-সাদা, নানা রঙ).
confidence: 0 to 1, how sure you are of the fabric type.` },
  inlineData(image)
], {
  type: "object",
  properties: {
    fabricId: { type: "string", enum: ids },
    color: { type: "string" },
    size: { type: "string", enum: ["than", "large", "small"] },
    grade: { type: "string", enum: ["A", "B", "C"] },
    confidence: { type: "number" }
  },
  required: ["fabricId", "color", "size", "grade", "confidence"]
}));
