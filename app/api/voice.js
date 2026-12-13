// Bangla speech -> quantity (kg), price (Tk per kg) and location.
// Takes recorded audio (data URL) or already-transcribed text.
import { gemini, inlineData, handler } from "./_gemini.js";

export default handler(async ({ audio, text }) => {
  const parts = [{ text: `A jhut (garment scrap) seller in Bangladesh describes a lot of fabric in Bangla or Banglish.
Write the exact transcript in Bangla script, then extract:
kg = total quantity in kilograms (number), price = asking price in Taka per kg (number), area = place name in Bangla (e.g. মিরপুর ১০).
Bangla number words: দুইশো = 200, দেড়শো = 150, আড়াইশো = 250. Use null for anything not said.` }];
  if (audio) parts.push(inlineData(audio)); else parts.push({ text: "Seller said: " + text });
  return gemini(parts, {
    type: "object",
    properties: {
      transcript: { type: "string" },
      kg: { type: "number", nullable: true },
      price: { type: "number", nullable: true },
      area: { type: "string", nullable: true }
    },
    required: ["transcript", "kg", "price", "area"]
  });
});
