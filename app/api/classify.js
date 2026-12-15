// What is in a seller's photo: fabric type (or accessory / scrap kind), colour, piece size and grade.
// Gemini vision, restricted to the items in our own catalogue from the Mirpur field research.
import { gemini, inlineData, handler } from "./_gemini.js";
import { items, KINDS } from "../src/data/fabrics.js";

const ids = items.map(f => f.id);
const list = items.map(f => `${f.id} = ${f.en} (${f.bn})`).join("; ");
const kindIds = [...new Set(Object.values(KINDS).flat().map(k => k.id)), "none"];
const kindOf = items.filter(f => f.kinds).map(f => `${f.id} -> ${f.kinds}`).join(", ");
const kindHelp = Object.entries(KINDS).map(([g, l]) => `${g}: ${l.map(k => k.id + " (" + k.bn + ")").join(", ")}`).join("; ");

export default handler(async ({ image }) => gemini([
  { text: `You are helping a garment-scrap (jhut) trader in Bangladesh. Look at what is in the photo: usually fabric, sometimes garment accessories (buttons, zippers, lace, thread, labels) or a heap of small cutting scraps (chindi).
Choose the item ONLY from this list: ${list}.
Use an acc_ id only when accessories are the main thing in the photo, and a scrap_ id only for heaps of small mixed offcuts.
size: "than" for a roll or long uncut length, "large" for big cut pieces, "small" for small offcuts/scraps.
grade: "A" clean, uniform, usable pieces; "B" some mixing or small defects; "C" very mixed, dirty or tiny scraps.
color: the main colour in Bangla (e.g. সাদা, নীল, কালো, লাল-সাদা, নানা রঙ).
confidence: 0 to 1, how sure you are of the item type.
kind: pick from the list that belongs to the item (${kindOf}); "none" for other items or if you cannot tell. Lists: ${kindHelp}.
Shirt/plastic/pearl/coconut/wood buttons are acc_button; metal, jeans, snap, rivet and stone buttons are acc_button_metal. Nylon and invisible zippers are acc_zipper; metal and jacket zippers acc_zipper_metal; zipper tape on a roll acc_zipper_roll. Clean white cotton offcuts are scrap_white.
For scraps, give color as সাদা, হালকা রঙ or নানা রঙ when that fits.` },
  inlineData(image)
], {
  type: "object",
  properties: {
    fabricId: { type: "string", enum: ids },
    color: { type: "string" },
    size: { type: "string", enum: ["than", "large", "small"] },
    grade: { type: "string", enum: ["A", "B", "C"] },
    confidence: { type: "number" },
    kind: { type: "string", enum: kindIds }
  },
  required: ["fabricId", "color", "size", "grade", "confidence", "kind"]
}));
