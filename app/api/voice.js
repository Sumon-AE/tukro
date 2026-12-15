// Bangla speech -> quantity (in the unit the seller used), price per that unit, and location.
// Takes recorded audio (data URL) or already-transcribed text, plus the units this item can be sold in.
import { gemini, inlineData, handler } from "./_gemini.js";

const UNITS = ["kg", "maund", "gaz", "gross", "dozen", "piece", "cone", "roll", "bosta"];

export default handler(async ({ audio, text, units }) => {
  const allowed = Array.isArray(units) && units.length ? units.filter(u => UNITS.includes(u)) : ["kg"];
  const parts = [{ text: `A jhut (garment scrap) seller in Bangladesh describes a lot in Bangla or Banglish: fabric, accessories (buttons, zippers, thread) or cutting scraps.
Write the exact transcript in Bangla script, then extract:
qty = the quantity as a number, unit = the unit the seller used: kg (কেজি), maund (মণ/মন), gaz (গজ), gross (গ্রোস, 144 pieces), dozen (ডজন, also বক্স of 12 thread cones), piece (পিস/টা), cone (কোন), roll (রোল), bosta (বস্তা, a sack).
This item is normally sold by: ${allowed.join(", ")}. If no unit is said, use ${allowed[0]}.
price = asking price in Taka (number) per the unit it was said for; when the quantity is in maund but the price is per kg ("দুই মণ, কেজি আড়াইশো"), give unit maund and the per-kg price. If a price is given per maund, divide it by 40 so it is per kg.
 area = place name in Bangla (e.g. মিরপুর ১০).
Bangla number words: দুইশো = 200, দেড়শো = 150, আড়াইশো = 250, সাড়ে তিনশো = 350. Use null for anything not said.` }];
  if (audio) parts.push(inlineData(audio)); else parts.push({ text: "Seller said: " + text });
  const r = await gemini(parts, {
    type: "object",
    properties: {
      transcript: { type: "string" },
      qty: { type: "number", nullable: true },
      unit: { type: "string", enum: UNITS, nullable: true },
      price: { type: "number", nullable: true },
      area: { type: "string", nullable: true }
    },
    required: ["transcript", "qty", "unit", "price", "area"]
  });
  // kg kept for older app versions; a maund is 40 kg
  const kg = r.qty == null ? null : r.unit === "maund" ? r.qty * 40 : (r.unit || "kg") === "kg" ? r.qty : null;
  return { ...r, kg };
});
