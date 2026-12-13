// AI calls. Each one tries the server (/api, which holds the Gemini key) and falls back to
// simple on-device rules, so the app keeps working without a network or before the keys are set.
import { fabrics, suggestPrice } from "../data/fabrics.js";
import { parseBnNumber, toLatin } from "./bn.js";

async function post(path, body) {
  const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(path + " " + r.status);
  return r.json();
}

/* ---------- 1. fabric from a photo ----------
   Day 3 replaces the server call with our own model trained on the team's jhut photos (runs in the browser). */
export async function classifyPhoto(dataUrl) {
  try {
    const r = await post("/api/classify", { image: dataUrl });
    const f = fabrics.find(x => x.id === r.fabricId);
    if (!f) throw new Error("unknown fabric");
    return { ...r, fabricBn: f.bn, price: suggestPrice(f.id, r.size, r.grade), source: "server" };
  } catch (e) {
    return null; // no guess: the seller picks the fabric by hand
  }
}

/* ---------- 2. quantity, price and place from Bangla speech ---------- */
export async function parseSpeech({ audio, text }) {
  try { return { ...(await post("/api/voice", { audio, text })), source: "server" }; }
  catch { return text ? { ...extractLocal(text), transcript: text, source: "local" } : null; }
}
const AREAS = ["মিরপুর", "আশুলিয়া", "সাভার", "গাজীপুর", "টঙ্গী", "নারায়ণগঞ্জ", "উত্তরা", "কেরানীগঞ্জ", "বোর্ডবাজার", "কালিয়াকৈর"];
export function extractLocal(t) {
  const words = t.replace(/[,।]/g, " ").split(/\s+/);
  let kg = null, price = null, area = null;
  words.forEach((w, i) => {
    const n = parseBnNumber(w);
    if (n == null) return;
    const near = words.slice(i + 1, i + 3).join(" ");
    const before = words.slice(Math.max(0, i - 2), i).join(" ");
    if (/কেজি|kg/i.test(near) && !/টাকা/.test(near) && kg == null && !/কেজি/.test(before)) kg = n;
    else if (/টাকা|tk/i.test(near) || /কেজি/.test(before)) price = n;
  });
  const a = AREAS.find(x => t.includes(x));
  if (a) { const m = t.match(new RegExp(a + "\\s*([০-৯\\d]+|দশ|এগারো|বারো|এক|দুই)?")); area = a + (m && m[1] ? " " + (parseBnNumber(m[1]) ?? m[1]) : ""); }
  return { kg, price, area: area ? toLatin(area).replace(/\d+/g, d => d.replace(/\d/g, x => "০১২৩৪৫৬৭৮৯"[x])) : null };
}

/* ---------- 3. buyer search: what they want to make, or a fabric name ---------- */
const alias = {
  cotton: ["সুতি", "cotton", "suti", "shuti", "koton"], poplin: ["পপলিন", "poplin"], jersey: ["জার্সি", "jersey", "jarsi", "genji kapor"],
  georgette: ["জর্জেট", "georgette", "jorjet"], voile: ["ভয়েল", "ভয়েল", "voile", "voyel"], gabardine: ["গ্যাবার্ডিন", "gabardine", "gabadin"],
  denim: ["ডেনিম", "জিন্স", "denim", "jeans", "jins"], check: ["চেক", "check", "chek"], silk: ["সিল্ক", "silk", "রেশম"],
  linen: ["লিনেন", "লিলেন", "linen", "lilen"], fleece: ["ফ্লিস", "টেরি", "fleece", "terry", "flis"], pique: ["পিকে", "pique", "pk"],
  rayon: ["রেয়ন", "ভিসকস", "rayon", "viscose"], cambric: ["ক্যামব্রিক", "cambric"], twill: ["টুইল", "twill"],
  satin: ["সাটিন", "satin"], muslin: ["মসলিন", "হাফ-সিল্ক", "muslin"], khadi: ["খাদি", "খদ্দর", "khadi", "khaddar"], net: ["নেট", "টিস্যু", "net", "tissue"]
};
const productWords = { // banglish/english -> words used in the shops' "uses" lists
  "jama": "পোশাক", "baccha": "বাচ্চাদের", "bacca": "বাচ্চাদের", "kids": "বাচ্চাদের", "shirt": "শার্ট", "panjabi": "পাঞ্জাবি", "punjabi": "পাঞ্জাবি",
  "saree": "শাড়ি", "shari": "শাড়ি", "sari": "শাড়ি", "orna": "ওড়না", "hijab": "হিজাব", "bag": "ব্যাগ", "beg": "ব্যাগ", "pant": "প্যান্ট",
  "hoodie": "হুডি", "jacket": "জ্যাকেট", "frock": "ফ্রক", "kurti": "কুর্তি", "kamiz": "কামিজ", "uniform": "ইউনিফর্ম", "t-shirt": "টি-শার্ট", "tshirt": "টি-শার্ট",
  "fotua": "ফতুয়া", "lungi": "লুঙ্গি", "gown": "গাউন", "borka": "বোরকা", "blouse": "ব্লাউজ", "sheet": "চাদর", "bedsheet": "চাদর"
};
export async function searchFabrics(q) {
  try { return { ...(await post("/api/search", { q })), source: "server" }; }
  catch { return { ...searchLocal(q), source: "local" }; }
}
export function searchLocal(q) {
  const s = q.toLowerCase().trim();
  if (!s) return { fabricIds: [], mode: "none" };
  const named = Object.keys(alias).filter(id => alias[id].some(a => s.includes(a)));
  if (named.length) return { fabricIds: named, mode: "fabric" };
  const terms = s.split(/\s+/).map(w => { const k = Object.keys(productWords).find(k => w.startsWith(k)); return k ? productWords[k] : w; }).filter(w => w.length > 1);
  const scored = fabrics.map(f => ({ id: f.id, score: terms.reduce((n, t) => n + f.uses.filter(u => u.includes(t) || t.includes(u)).length, 0) }))
    .filter(x => x.score > 0).sort((a, b) => b.score - a.score);
  return { fabricIds: scored.map(x => x.id), mode: scored.length ? "product" : "none" };
}
