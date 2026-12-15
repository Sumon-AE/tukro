// AI calls. Each one tries the server (/api, which holds the Gemini key) and falls back to
// simple on-device rules, so the app keeps working without a network or before the keys are set.
import { fabrics, items, itemById, suggestPrice, kindsInText } from "../data/fabrics.js";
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
    ...d, color: server?.color || "", size, grade, fabricBn: f?.bn, kind: server?.kind && server.kind !== "none" ? server.kind : "",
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
// Gemini turns speech into text and finds the quantity, its unit and the price; our own parser checks the
// trader's units on top (মণ = 40 kg, গজ, গ্রোস, ডজন, পিস, কোন). units: what this item can be sold in.
// Returns { transcript, qty, unit, price, area }, with a quantity in মণ already turned into kg.
export async function parseSpeech({ audio, text, units = ["kg"] }) {
  try {
    const r = await post("/api/voice", { audio, text, units });
    const mine = r.transcript ? extractLocal(r.transcript, units) : {};
    let qty = r.qty ?? r.kg ?? null, unit = r.unit || (r.qty == null && r.kg != null ? "kg" : null);
    if (unit === "maund") { qty = qty * 40; unit = "kg"; }
    if (/মণ|মন\s|maund/i.test(r.transcript || "") && mine.unit === "kg" && mine.qty) { qty = mine.qty; unit = "kg"; } // "দুই মণ" -> 80 kg
    return { transcript: r.transcript, qty: qty ?? mine.qty, unit: unit || mine.unit, price: r.price ?? mine.price, area: r.area || mine.area, source: "server" };
  }
  catch { return text ? { ...extractLocal(text, units), transcript: text, source: "local" } : null; }
}
const AREAS = ["মিরপুর", "আশুলিয়া", "সাভার", "গাজীপুর", "টঙ্গী", "নারায়ণগঞ্জ", "উত্তরা", "কেরানীগঞ্জ", "বোর্ডবাজার", "কালিয়াকৈর"];
// spoken unit words -> our units
const UNIT_WORDS = [[/^(কেজি|kg)/i, "kg"], [/^(গজ|gaz|yard)/i, "gaz"], [/^(গ্রোস|গ্রস|gross)/i, "gross"], [/^(ডজন|বক্স|dozen|box)/i, "dozen"], [/^(পিস|piece|pcs)/i, "piece"], [/^(কোন|cone)/i, "cone"], [/^(রোল|roll)/i, "roll"], [/^(বস্তা|bosta|sack)/i, "bosta"]];
const unitWord = w => (UNIT_WORDS.find(([re]) => re.test(w || "")) || [])[1] || null;
export function extractLocal(t, units = ["kg"]) {
  const words = t.replace(/[,।]/g, " ").split(/\s+/);
  let qty = null, unit = null, price = null, area = null;
  words.forEach((w, i) => {
    const n = parseBnNumber(w);
    if (n == null) return;
    const next = words[i + 1] || "", near = words.slice(i + 1, i + 3).join(" ");
    const prev = unitWord(words[i - 1]) || unitWord(words[i - 2]);
    if (/^(মণ|মন|maund)/i.test(next) && qty == null) { qty = n * 40; unit = "kg"; }          // 1 মণ = 40 kg
    else if (unitWord(next) && !/টাকা/.test(near) && qty == null && !prev) { qty = n; unit = unitWord(next); }
    else if (/টাকা|tk/i.test(near) || prev || /মণ|মন/.test(words[i - 1] || "")) price = n;
  });
  if (qty != null && !unit) unit = units[0];
  const a = AREAS.find(x => t.includes(x));
  if (a) { const m = t.match(new RegExp(a + "\\s*([০-৯\\d]+|দশ|এগারো|বারো|এক|দুই)?")); area = a + (m && m[1] ? " " + (parseBnNumber(m[1]) ?? m[1]) : ""); }
  return { qty, unit, kg: unit === "kg" ? qty : null, price, area: area ? toLatin(area).replace(/\d+/g, d => d.replace(/\d/g, x => "০১২৩৪৫৬৭৮৯"[x])) : null };
}

/* ---------- 3. buyer search: what they want to make, or a fabric name ---------- */
export const alias = {
  cotton: ["সুতি", "cotton", "suti", "shuti", "koton"], poplin: ["পপলিন", "poplin"], jersey: ["জার্সি", "jersey", "jarsi", "genji kapor"],
  georgette: ["জর্জেট", "georgette", "jorjet"], voile: ["ভয়েল", "ভয়েল", "voile", "voyel"], gabardine: ["গ্যাবার্ডিন", "gabardine", "gabadin"],
  denim: ["ডেনিম", "জিন্স", "denim", "jeans", "jins"], check: ["চেক", "check", "chek"], silk: ["সিল্ক", "silk", "রেশম"],
  linen: ["লিনেন", "লিলেন", "linen", "lilen"], fleece: ["ফ্লিস", "টেরি", "fleece", "terry", "flis"], pique: ["পিকে", "pique", "pk"],
  rayon: ["রেয়ন", "ভিসকস", "rayon", "viscose"], cambric: ["ক্যামব্রিক", "cambric"], twill: ["টুইল", "twill"],
  satin: ["সাটিন", "satin"], muslin: ["মসলিন", "হাফ-সিল্ক", "muslin"], khadi: ["খাদি", "খদ্দর", "khadi", "khaddar"], net: ["নেট", "টিস্যু", "net", "tissue"],
  acc_button: ["বোতাম", "button", "botam"], acc_button_metal: ["বোতাম", "button", "botam", "জিন্সের বোতাম", "মেটাল বোতাম", "jeans button", "রিভেট", "rivet", "স্ন্যাপ", "snap"],
  acc_zipper: ["চেইন", "জিপার", "zipper", "zip", "chain", "chen"], acc_zipper_metal: ["চেইন", "জিপার", "zipper", "zip", "chain", "chen"],
  acc_zipper_roll: ["রোল চেইন", "রানার", "runner", "zipper roll"], acc_lace: ["লেস", "পাইপিং", "lace", "les", "piping"],
  acc_thread: ["সুতা", "thread", "suta", "কোন"], acc_label: ["লেবেল", "ট্যাগ", "label", "tag"],
  scrap_small: ["গুড়া", "ভরাট", "filling", "gura"], scrap_mid: ["চিন্দি", "ছাঁট", "chindi", "chhat", "rag", "জুট"], scrap_big: ["প্যানেল", "জোড়াতালি", "panel", "patchwork"],
  scrap_white: ["সাদা চিন্দি", "সাদা সুতির চিন্দি", "white chindi", "wiping", "ওয়াইপিং", "মোছা"]
};
const productWords = { // banglish/english -> words used in the shops' "uses" lists
  "জামা": "পোশাক", "jama": "পোশাক", "baccha": "বাচ্চাদের", "bacca": "বাচ্চাদের", "kids": "বাচ্চাদের", "shirt": "শার্ট", "panjabi": "পাঞ্জাবি", "punjabi": "পাঞ্জাবি",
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
  // the longest name that matches goes first: "সাদা সুতির চিন্দি" is white chindi before plain chindi
  const best = id => Math.max(0, ...alias[id].filter(a => s.includes(a)).map(a => a.length));
  const named = Object.keys(alias).filter(id => best(id) > 0).sort((a, b) => best(b) - best(a));
  // "নারিকেলের বোতাম", or just "নারিকেল": a kind word points to the items that come in that kind
  const groups = kindsInText(s).map(k => k.split(":")[0]);
  const byKind = items.filter(f => groups.includes(f.kinds) && !named.includes(f.id)).map(f => f.id);
  if (named.length) return { fabricIds: named.some(id => itemById(id)?.kinds) ? named : [...named, ...byKind], mode: "fabric" };
  if (byKind.length) return { fabricIds: byKind, mode: "fabric" };
  const terms = s.split(/\s+/).map(w => { const k = Object.keys(productWords).find(k => w.startsWith(k)); return k ? productWords[k] : w; }).filter(w => w.length > 1);
  // what to make is mostly about the cloth: fabrics first, scraps next, accessories only as extras
  const CAT_W = { fabric: 1, scrap: 0.6, acc: 0.35 };
  const scored = items.map(f => ({ id: f.id, score: (CAT_W[f.cat] ?? 1) * terms.reduce((n, t) => n + f.uses.filter(u => u.includes(t) || t.includes(u)).length, 0) }))
    .filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 6);
  return { fabricIds: scored.map(x => x.id), mode: scored.length ? "product" : "none" };
}
