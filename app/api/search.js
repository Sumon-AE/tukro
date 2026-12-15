// Buyer search: what they want to make, or an item name (fabric, accessory, scraps), in Bangla, Banglish or English.
// The model only ranks items from our own catalogue and their uses, so answers stay grounded in field data.
import { gemini, handler } from "./_gemini.js";
import { items, KINDS } from "../src/data/fabrics.js";

const catalog = items.map(f => `${f.id}: ${f.en}/${f.bn}; used for ${f.uses.join(", ")}; ${f.why}` +
  (f.kinds ? `; comes in: ${KINDS[f.kinds].map(k => k.bn).join(", ")}` : "")).join("\n");

export default handler(async ({ q }) => gemini([{ text: `Catalogue of the Mirpur jhut market (fabrics, garment accessories acc_*, and cutting scraps scrap_*):
${catalog}

A small tailor or entrepreneur in Bangladesh searched: "${String(q).slice(0, 200)}"
It may be a product they want to make, or the name of a fabric, accessory or scrap, in Bangla, Banglish or English.\nA kind word alone points to its item: নারিকেল/কাঠ/ঝিনুক/স্ন্যাপ = buttons, নাইলন কয়েল = zippers.
Return up to 5 ids from the catalogue, best first, mode "fabric" if they named an item or "product" if they described what to make,
and why_bn: one short Bangla sentence explaining what suits this.` }], {
  type: "object",
  properties: {
    fabricIds: { type: "array", items: { type: "string", enum: items.map(f => f.id) } },
    mode: { type: "string", enum: ["fabric", "product", "none"] },
    why_bn: { type: "string" }
  },
  required: ["fabricIds", "mode", "why_bn"]
}));
