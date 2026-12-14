// AI calls. Each one tries the server (/api, which holds the Gemini key) and falls back to
// simple on-device rules, so the app keeps working without a network or before the keys are set.
import { fabrics, items, itemById, suggestPrice } from "../data/fabrics.js";
import { parseBnNumber, toLatin } from "./bn.js";

// Every AI call gives up after 25 seconds, so a slow network never leaves the screen spinning
async function post(path, body, ms = 25000) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctl.signal });
    if (!r.ok) throw new Error(path + " " + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

/* ---------- 1. fabric from a photo ----------
   Two opinions:
   - our own model (runs in the phone, trained on the team's shop photos) names the fabric in a
     second or two, so the seller sees an answer at once;
   - Gemini, on the server, answers a little later with its own guess plus colour, piece size and grade.
   We always fill in the best guess. If our model is at least 70% sure, or Gemini says the same,
   it is marked sure. Otherwise it is marked "please check", with the next choices one tap away. */
import { recogniseFabric, loadFabricModel, modelReady, MODEL_CLASSES } from "./fabricModel.js";
export { loadFabricModel, modelReady };
export const SURE = 0.7; // held-out shop photos: 99.3% correct at or above this (59% of photos)

export function decide(own, server) {
  const top = own?.[0];
  const choices = own ? own.filter((x, i) => i < 3 && (i < 2 || x.p >= 0.05)).map(x => x.id) : [];
  if (server?.fabricId && !choices.includes(server.fabricId)) choices.push(server.fabricId);
  if (!top) return server?.fabricId ? { fabricId: server.fabricId, confidence: server.confidence ?? 0.5, how: "server", choices } : null;
  if (top.p >= SURE) return { fabricId: top.id, confidence: top.p, how: "own", choices };
  if (server?.fabricId === top.id) return { fabricId: top.id, confidence: Math.max(top.p, 0.8), how: "both", choices };
  return { fabricId: top.id, confidence: top.p, how: "check", choices }; // best guess, seller should check
}

function build(own, server) {
  const d = decide(own, server);
  if (!d) return null;
  const f = itemById(d.fabricId);
  const size = server?.size || "large", grade = server?.grade || "B";
  return {
    ...d, color: server?.color || "", size, grade, fabricBn: f?.bn,
    price: f ? suggestPrice(f.id, size, grade) : null, serverDone: !!server,
    own: own ? own.slice(0, 3) : null, server: server ? { fabricId: server.fabricId, confidence: server.confidence } : null
  };
}

// Gemini answers first, so the seller gets a fast answer. Then, without making the seller wait, our own
// in-browser model gives a second opinion (only on a good connection; the model is 16 MB the first time).
// Both agree: marked "two AIs agree". They differ: the other answer is offered as a one-tap choice.
// No internet or Gemini down: our own model answers alone.
const fastNet = () => { const c = navigator.connection; return !c || (!c.saveData && !/2g/.test(c.effectiveType || "")); };
export async function classifyPhoto(dataUrl, onUpdate = () => {}) {
  const server = await post("/api/classify", { image: dataUrl }).catch(() => null);
  if (server?.fabricId) {
    const first = build(null, server); onUpdate(first);
    if (!fastNet() || !MODEL_CLASSES.includes(server.fabricId)) return first; // our model only knows these items
    const own = await recogniseFabric(dataUrl).catch(() => null);
    if (!own) return first;
    const top = own[0], agree = top.id === server.fabricId;
    const r = { ...first, own: own.slice(0, 3), how: agree ? "both" : first.how,
      confidence: agree ? Math.max(first.confidence, top.p) : first.confidence,
      choices: agree ? first.choices : [server.fabricId, ...own.filter(x => x.p >= 0.2 && x.id !== server.fabricId).slice(0, 2).map(x => x.id)] };
    onUpdate(r); return r;
  }
  const own = await recogniseFabric(dataUrl).catch(() => null);
  const r = own ? build(own, null) : null;
  if (r) onUpdate(r);
  return r;
}

/* ---------- 2. quantity, price and place from Bangla speech ---------- */
// Gemini turns speech into text; our own parser checks the trader's units (মণ = 40 kg, গজ) on top.
export async function parseSpeech({ audio, text }) {
  try {
    const r = await post("/api/voice", { audio, text });
    const mine = r.transcript ? extractLocal(r.transcript) : {};
    if (/মণ|মন\s|maund/i.test(r.transcript || "") && mine.kg) r.kg = mine.kg; // "দুই মণ" -> 80 kg
    return { ...r, kg: r.kg ?? mine.kg, price: r.price ?? mine.price, area: r.area || mine.area, source: "server" };
  }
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
    if (/মণ|মন$|maund/i.test(words[i + 1] || "") && kg == null) kg = n * 40;   // 1 মণ = 40 kg
    else if (/কেজি|kg|গজ/i.test(near) && !/টাকা/.test(near) && kg == null && !/কেজি|গজ/.test(before)) kg = n;
    else if (/টাকা|tk/i.test(near) || /কেজি|গজ|মণ/.test(before)) price = n;
  });
  const a = AREAS.find(x => t.includes(x));
  if (a) { const m = t.match(new RegExp(a + "\\s*([০-৯\\d]+|দশ|এগারো|বারো|এক|দুই)?")); area = a + (m && m[1] ? " " + (parseBnNumber(m[1]) ?? m[1]) : ""); }
  return { kg, price, area: area ? toLatin(area).replace(/\d+/g, d => d.replace(/\d/g, x => "০১২৩৪৫৬৭৮৯"[x])) : null };
}

/* ---------- 3. buyer search: what they want to make, or a fabric name ---------- */
export const alias = {
  cotton: ["সুতি", "cotton", "suti", "shuti", "koton"], poplin: ["পপলিন", "poplin"], jersey: ["জার্সি", "jersey", "jarsi", "genji kapor"],
  georgette: ["জর্জেট", "georgette", "jorjet"], voile: ["ভয়েল", "ভয়েল", "voile", "voyel"], gabardine: ["গ্যাবার্ডিন", "gabardine", "gabadin"],
  denim: ["ডেনিম", "জিন্স", "denim", "jeans", "jins"], check: ["চেক", "check", "chek"], silk: ["সিল্ক", "silk", "রেশম"],
  linen: ["লিনেন", "লিলেন", "linen", "lilen"], fleece: ["ফ্লিস", "টেরি", "fleece", "terry", "flis"], pique: ["পিকে", "pique", "pk"],
  rayon: ["রেয়ন", "ভিসকস", "rayon", "viscose"], cambric: ["ক্যামব্রিক", "cambric"], twill: ["টুইল", "twill"],
  satin: ["সাটিন", "satin"], muslin: ["মসলিন", "হাফ-সিল্ক", "muslin"], khadi: ["খাদি", "খদ্দর", "khadi", "khaddar"], net: ["নেট", "টিস্যু", "net", "tissue"],
  acc_button: ["বোতাম", "button", "botam"], acc_zipper: ["চেইন", "জিপার", "zipper", "zip", "chain", "chen"], acc_lace: ["লেস", "lace", "les"],
  acc_thread: ["সুতা", "thread", "suta"], acc_label: ["লেবেল", "ট্যাগ", "label", "tag"],
  scrap_small: ["গুড়া", "ভরাট", "filling", "gura"], scrap_mid: ["চিন্দি", "ছাঁট", "chindi", "chhat", "rag", "জুট"], scrap_big: ["প্যানেল", "জোড়াতালি", "panel", "patchwork"]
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
  const scored = items.map(f => ({ id: f.id, score: terms.reduce((n, t) => n + f.uses.filter(u => u.includes(t) || t.includes(u)).length, 0) }))
    .filter(x => x.score > 0).sort((a, b) => b.score - a.score);
  return { fabricIds: scored.map(x => x.id), mode: scored.length ? "product" : "none" };
}
