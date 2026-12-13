// Shared Gemini call for the serverless functions. The key stays on the server (Vercel env var GEMINI_API_KEY).
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

export async function gemini(parts, schema) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts }],
      generationConfig: { temperature: 0.1, responseMimeType: "application/json", responseSchema: schema }
    })
  });
  if (!r.ok) throw new Error("Gemini " + r.status + " " + (await r.text()).slice(0, 300));
  const j = await r.json();
  return JSON.parse(j.candidates?.[0]?.content?.parts?.[0]?.text || "{}");
}

export function inlineData(dataUrl) {
  // Phones send types like "audio/webm;codecs=opus", so keep only the part before the first ";"
  const m = /^data:([^;,]+)[^,]*;base64,(.+)$/.exec(dataUrl || "");
  if (!m) throw new Error("bad data url");
  return { inlineData: { mimeType: m[1], data: m[2] } };
}

export function handler(fn) {
  return async (req, res) => {
    if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
    try { res.status(200).json(await fn(req.body || {})); }
    catch (e) { console.error(e); res.status(500).json({ error: String(e.message || e) }); }
  };
}
