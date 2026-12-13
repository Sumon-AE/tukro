// Buyer search: what they want to make, or a fabric name, in Bangla, Banglish or English.
// The model only ranks fabrics from our own price list and its uses, so answers stay grounded in field data.
import { gemini, handler } from "./_gemini.js";
import { fabrics } from "../src/data/fabrics.js";

const catalog = fabrics.map(f => `${f.id}: ${f.en}/${f.bn}; used for ${f.uses.join(", ")}; ${f.why}`).join("\n");

export default handler(async ({ q }) => gemini([{ text: `Fabric catalog from Mirpur jhut market:
${catalog}

A small tailor or entrepreneur in Bangladesh searched: "${String(q).slice(0, 200)}"
It may be a product they want to make or a fabric name, in Bangla, Banglish or English.
Return up to 5 fabric ids from the catalog, best first, mode "fabric" if they named a fabric or "product" if they described what to make,
and why_bn: one short Bangla sentence explaining what kind of fabric suits this.` }], {
  type: "object",
  properties: {
    fabricIds: { type: "array", items: { type: "string", enum: fabrics.map(f => f.id) } },
    mode: { type: "string", enum: ["fabric", "product", "none"] },
    why_bn: { type: "string" }
  },
  required: ["fabricIds", "mode", "why_bn"]
}));
