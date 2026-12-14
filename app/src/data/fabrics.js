// Field research, Mirpur 10 jhut market, Dec 13, 2026 (Team SA: Sumon and Ety).
// 29 shops visited. Prices are what the shops told us; "kg" is the jhut/wholesale
// rate per kilogram, "yard" is the fresh than (roll) rate per gaz (yard).
// Cut pieces (jhut) sell near the low end of the kg range; 10-20 kg in one go
// is usually Tk 40-80/kg cheaper.

export const fabrics = [
  { id: "cotton",    bn: "সুতি",            en: "Cotton",           kg: [180, 450], yard: [70, 130],  weight: "medium",
    uses: ["শার্ট", "ফতুয়া", "পাঞ্জাবি", "সালোয়ার-কামিজ", "বাচ্চাদের পোশাক", "বিছানার চাদর"],
    why: "বাতাস চলাচল করে ও আরামদায়ক" },
  { id: "poplin",    bn: "পপলিন",           en: "Poplin",           kg: [250, 420], yard: [60, 110],  weight: "light",
    uses: ["ফরমাল শার্ট", "স্কুল ড্রেস", "কামিজ", "পাঞ্জাবি", "ব্লাউজ"],
    why: "পাতলা কিন্তু ঘন ও টেকসই বুনন" },
  { id: "jersey",    bn: "জার্সি",           en: "Jersey",           kg: [220, 480], yard: [80, 150],  weight: "medium",
    uses: ["টি-শার্ট", "পোলো শার্ট", "ট্রাউজার", "স্পোর্টসওয়্যার", "বাচ্চাদের ঘরোয়া পোশাক"],
    why: "নরম ও স্ট্রেচেবল" },
  { id: "georgette", bn: "জর্জেট",           en: "Georgette",        kg: [200, 450], yard: [70, 180],  weight: "light",
    uses: ["শাড়ি", "পার্টি কামিজ", "গাউন", "বোরকা", "ওড়না", "হিজাব"],
    why: "হালকা, ঝরঝরে, ভাঁজ কম পড়ে" },
  { id: "voile",     bn: "ভয়েল",            en: "Voile",            kg: [280, 480], yard: [65, 120],  weight: "light",
    uses: ["ওড়না", "সুতি শাড়ি", "ব্লাউজ", "পেটিকোট", "গরমের পোশাক"],
    why: "খুব পাতলা ও কোমল সুতি" },
  { id: "gabardine", bn: "গ্যাবার্ডিন",       en: "Gabardine",        kg: [240, 420], yard: [120, 220], weight: "heavy",
    uses: ["চিনোস প্যান্ট", "ফরমাল প্যান্ট", "স্কুল-অফিস ইউনিফর্ম", "হালকা জ্যাকেট"],
    why: "ভারী, ঘন ও অত্যন্ত টেকসই" },
  { id: "denim",     bn: "ডেনিম",            en: "Denim",            kg: [200, 380], yard: [150, 280], weight: "heavy",
    uses: ["জিন্স প্যান্ট", "ডেনিম জ্যাকেট", "শার্ট", "স্কার্ট", "মজবুত ব্যাগ"],
    why: "অত্যন্ত মজবুত, রাফ-ইউজ উপযোগী" },
  { id: "check",     bn: "চেক",             en: "Check",            kg: [220, 400], yard: [80, 140],  weight: "medium",
    uses: ["ক্যাজুয়াল শার্ট", "ফতুয়া", "লুঙ্গি", "ফ্রক", "বাচ্চাদের পোশাক"],
    why: "আকর্ষণীয় ডিজাইন ও আরামদায়ক সুতা" },
  { id: "silk",      bn: "সিল্ক",            en: "Silk",             kg: [300, 650], yard: [120, 350], weight: "light",
    uses: ["শাড়ি", "পাঞ্জাবি", "লেহেঙ্গা", "ব্লাউজ", "ওড়না"],
    why: "মসৃণ, উজ্জ্বল, অভিজাত লুক" },
  { id: "linen",     bn: "লিনেন",            en: "Linen",            kg: [280, 500], yard: [100, 200], weight: "medium",
    uses: ["পাঞ্জাবি", "কুর্তি", "থ্রি-পিস", "ফতুয়া", "ক্যাজুয়াল শার্ট"],
    why: "দ্রুত ঘাম শোষে, ঠান্ডা রাখে" },
  { id: "fleece",    bn: "ফ্লিস/টেরি",        en: "Fleece / Terry",   kg: [200, 380], yard: [120, 220], weight: "heavy",
    uses: ["হুডি", "সোয়েটশার্ট", "জ্যাকেট", "শীতের ট্রাউজার"],
    why: "তুলতুলে, উষ্ণতা ধরে রাখে" },
  { id: "pique",     bn: "পিকে নিট",          en: "Pique knit",       kg: [250, 450], yard: [90, 160],  weight: "medium",
    uses: ["পোলো টি-শার্ট", "কর্পোরেট ইউনিফর্ম"],
    why: "জালি বুনন, ঘাম জমতে দেয় না" },
  { id: "rayon",     bn: "রেয়ন/ভিসকস",       en: "Rayon / Viscose",  kg: [250, 460], yard: [80, 150],  weight: "light",
    uses: ["টপস", "কামিজ", "প্লাজো", "স্কার্ট", "ম্যাক্সি ড্রেস"],
    why: "রেশমের মতো নরম, সুন্দরভাবে বসে" },
  { id: "cambric",   bn: "ক্যামব্রিক কটন",     en: "Cambric cotton",   kg: [280, 480], yard: [80, 140],  weight: "light",
    uses: ["অফিসিয়াল শার্ট", "পাঞ্জাবি", "কুর্তি", "রুমাল", "শিশুদের নরম পোশাক"],
    why: "সমতল, মসৃণ ও টেকসই" },
  { id: "twill",     bn: "টুইল কটন",          en: "Twill cotton",     kg: [200, 420], yard: [110, 190], weight: "heavy",
    uses: ["কার্গো প্যান্ট", "থ্রি-কোয়ার্টার", "ক্যাজুয়াল শার্ট", "অ্যাপ্রোন"],
    why: "কোনাকুনি বুনন, সহজে ছেঁড়ে না" },
  { id: "satin",     bn: "সাটিন",            en: "Satin",            kg: [240, 480], yard: [90, 220],  weight: "light",
    uses: ["পার্টি গাউন", "রাতের পোশাক", "ব্লাউজ", "পাঞ্জাবি", "ভেতরের আস্তর"],
    why: "চকচকে ও পিচ্ছিল" },
  { id: "muslin",    bn: "মসলিন/হাফ-সিল্ক",    en: "Muslin / Half-silk", kg: [320, 650], yard: [130, 300], weight: "light",
    uses: ["জামদানি বা উৎসবের শাড়ি", "ওড়না", "ফতুয়া", "প্রিমিয়াম পাঞ্জাবি"],
    why: "খুব হালকা, স্বচ্ছ, রাজকীয়" },
  { id: "khadi",     bn: "খাদি/খদ্দর",         en: "Khadi",            kg: [260, 450], yard: [100, 180], weight: "heavy",
    uses: ["দেশীয় পাঞ্জাবি", "ফতুয়া", "শাল", "কুর্তি"],
    why: "মোটা সুতার বুনন, শীতে উষ্ণ গরমে আরাম" },
  { id: "net",       bn: "নেট/টিস্যু",         en: "Net / Tissue",     kg: [220, 500], yard: [60, 200],  weight: "light",
    uses: ["বাচ্চাদের পার্টি ফ্রক", "ওয়েডিং গাউন", "ওড়না", "শাড়ি", "জামার হাতার ডিজাইন"],
    why: "ফোলানো ও জমকালো ডিজাইন" }
];

// Garment accessories and scraps. Prices from our second field visit (Mirpur 1 and 10, 8 accessory
// shops + 31 jhut shops, Dec 14, 2026). Buttons and zippers from garment stock lots sell by the kg;
// lace sells by the gaz (yard). Thread and labels: no price data yet, so no market rate is shown.
export const extras = [
  { id: "acc_button", cat: "acc", unit: "kg", bn: "বোতাম", en: "Buttons", kg: [150, 400], weight: "heavy",
    uses: ["শার্ট", "পাঞ্জাবি", "প্যান্ট", "বাচ্চাদের পোশাক", "জ্যাকেট"], why: "পোশাক বানাতে সবসময় লাগে" },
  { id: "acc_zipper", cat: "acc", unit: "kg", bn: "চেইন (জিপার)", en: "Zippers", kg: [150, 400], weight: "heavy",
    uses: ["প্যান্ট", "জ্যাকেট", "ব্যাগ", "হুডি", "স্কার্ট"], why: "পোশাক ও ব্যাগে লাগে" },
  { id: "acc_lace", cat: "acc", unit: "gaz", bn: "লেস", en: "Lace", kg: [8, 70], weight: "light",
    uses: ["কামিজ", "ওড়না", "বাচ্চাদের ফ্রক", "ব্লাউজ", "শাড়ির পাড়"], why: "নকশা ও সাজসজ্জায় লাগে" },
  { id: "acc_thread", cat: "acc", unit: "kg", bn: "সুতা", en: "Thread", kg: null, weight: "medium",
    uses: ["সেলাই", "এমব্রয়ডারি", "নকশি কাঁথা"], why: "সব সেলাইয়ে লাগে" },
  { id: "acc_label", cat: "acc", unit: "kg", bn: "লেবেল/ট্যাগ", en: "Labels", kg: null, weight: "light",
    uses: ["ব্র্যান্ড লেবেল", "সাইজ ট্যাগ"], why: "রেডিমেড পোশাকে লাগে" },
  { id: "scrap_small", cat: "scrap", unit: "kg", bn: "ছোট চিন্দি (গুড়া ঝুট)", en: "Small scraps", kg: [15, 40], weight: "medium",
    uses: ["বালিশ-তোশকের ভরাট", "পুতুল ও সফট টয়", "প্যাকিং"], why: "একদম ছোট টুকরো, তুলার বদলে ভরাটে লাগে" },
  { id: "scrap_mid", cat: "scrap", unit: "kg", bn: "মাঝারি চিন্দি", en: "Medium scraps", kg: [45, 90], weight: "medium",
    uses: ["মেশিন মোছা", "পাপোশ", "ঝাড়ন", "গ্যারেজ-ওয়ার্কশপ"], why: "হাতের তালুর মাপের টুকরো" },
  { id: "scrap_big", cat: "scrap", unit: "kg", bn: "বড় প্যানেল চিন্দি", en: "Large panel scraps", kg: [100, 180], weight: "medium",
    uses: ["জোড়াতালি দিয়ে বাচ্চাদের জামা", "নকশিকাঁথা", "কুশন কভার", "পকেট ও পাইপিং"], why: "বড় ও চওড়া কাটিং পিস" }
];
export const UNIT_BN = { kg: "কেজি", gaz: "গজ" };
export const CATS = [
  { id: "fabric", bn: "কাপড়" }, { id: "acc", bn: "এক্সেসরিজ" }, { id: "scrap", bn: "চিন্দি/ছাঁট" }
];
// Everything a listing can be: fabrics (cat "fabric") plus accessories and scraps
export const items = [...fabrics.map(f => ({ ...f, cat: "fabric", unit: "kg" })), ...extras];
export const unitOf = l => UNIT_BN[l.unit || itemById(l.fabricId)?.unit || "kg"];
export const itemById = id => items.find(x => x.id === id);

// Yards per kg, from the shops: light fabrics (georgette, net, voile) 4-6, heavy (denim, fleece, gabardine) 1.5-2.5
export const yardsPerKg = { light: [4, 6], medium: [2.5, 4], heavy: [1.5, 2.5] };
export const bulkDiscount = { minKg: 10, perKg: [40, 80] };

// Suggested price for a listing: cut pieces sit near the low end, than/large pieces higher, grade moves it within the range
export function suggestPrice(fabricId, size, grade) {
  const f = items.find(x => x.id === fabricId);
  if (!f || !f.kg) return null;
  const [lo, hi] = f.kg;
  const pos = f.cat !== "fabric" ? 0.4 : { than: 0.6, large: 0.35, small: 0.1 }[size] ?? 0.3;
  const adj = { A: 0.15, B: 0, C: -0.1 }[grade] ?? 0;
  const t = Math.min(1, Math.max(0, pos + adj));
  const step = hi - lo < 100 ? 5 : 10, band = Math.max(step, Math.round((hi - lo) * 0.15 / step) * step);
  const mid = Math.round((lo + (hi - lo) * t) / step) * step;
  return { low: Math.max(lo, mid - band), high: Math.min(hi, mid + band), mid };
}

export const shopsVisited = [
  "আরাফাত এন্টারপ্রাইজ", "ভাসান এন্টারপ্রাইজ", "জাকিয়া এন্টারপ্রাইজ", "তালুকদার এন্টারপ্রাইজ", "ফারজানা এন্টারপ্রাইজ",
  "মোস্তফা এন্টারপ্রাইজ", "জুবায়ের এন্টারপ্রাইজ", "আল্লাহর দান এন্টারপ্রাইজ", "মেহেরিমা এন্টারপ্রাইজ", "সামির এন্টারপ্রাইজ",
  "আলামিন এন্টারপ্রাইজ", "পি কে বাড়ি", "আব্দুল্লাহ এন্টারপ্রাইজ", "হাবিবুল্লাহ এন্টারপ্রাইজ", "মনিকা আক্তার এন্টারপ্রাইজ",
  "শেখ ফরিদ এন্টারপ্রাইজ", "বিসমিল্লাহ এন্টারপ্রাইজ", "বন্ধু এন্টারপ্রাইজ", "অন্তরা এন্টারপ্রাইজ", "এ কে এন্টারপ্রাইজ",
  "খাজা গরিব নেওয়াজ এন্টারপ্রাইজ", "আনিকা এন্টারপ্রাইজ", "তানহা ফেব্রিক্স", "পলক এক্সেসরিজ", "হাসান",
  "মিম", "মিম এক্সপোর্ট", "ভাই ভাই ট্রেডার্স", "শাহিন ট্রেডার্স"
];
