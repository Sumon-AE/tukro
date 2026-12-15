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

// Garment accessories and scraps, from our field report (Team SA, Mirpur 10, Dec 15, 2026): kg rates from
// the Mirpur 10 shops and jhut aratdars (31 places), and gross / dozen / piece / cone / gaz / roll / bosta
// rates checked against the Gulistan-Chawkbazar wholesale trims market and garment-trims suppliers.
// prices[unit] = [low, high] Tk per that unit. A kind can have its own prices (premium pearl buttons).
// openHigh: the report gives only a floor ("১,২০০+"), so we never call a higher price too high.
// bosta (sack, 25-30 kg) for coloured chindi: the kg rate x 25, inside the report's Tk 400-3,500 per bosta.
export const extras = [
  { id: "acc_button", cat: "acc", unit: "kg", units: ["kg", "gross", "dozen", "piece"], kinds: "button",
    bn: "শার্ট ও প্লাস্টিকের বোতাম", short: "বোতাম", en: "Shirt and plastic buttons", weight: "heavy",
    prices: { kg: [150, 250], gross: [180, 300], dozen: [15, 30], piece: [1.5, 3] },
    uses: ["ফরমাল শার্ট", "ক্যাজুয়াল শার্ট", "স্কুল ড্রেস", "ব্লাউজ", "পাঞ্জাবি", "বাচ্চাদের পোশাক"], why: "৪-ছিদ্রের পলিয়েস্টার, চক ও পার্ল বোতাম; সাইজ ও ফিনিশিং ভেদে দাম বদলায়" },
  { id: "acc_button_metal", cat: "acc", unit: "kg", units: ["kg", "gross", "dozen", "piece"], kinds: "button_metal",
    bn: "মেটাল ও জিন্সের বোতাম", short: "বোতাম", en: "Metal, jeans and fancy buttons", weight: "heavy",
    prices: { kg: [250, 450], gross: [300, 1100], dozen: [30, 120], piece: [3, 25] },
    uses: ["জিন্স প্যান্ট", "গ্যাবার্ডিন প্যান্ট", "জ্যাকেট", "পাঞ্জাবি", "পার্টি ড্রেস"], why: "ব্রাস শ্যাংক, রিভেট, স্ন্যাপ ও পাথরের মজবুত বোতাম" },
  { id: "acc_zipper", cat: "acc", unit: "kg", units: ["kg", "gross", "dozen", "piece"], kinds: "zipper",
    bn: "নাইলন ও ইনভিজিবল চেইন", short: "চেইন", en: "Nylon and invisible zippers", weight: "heavy",
    prices: { kg: [180, 320], gross: [950, 1600], dozen: [65, 130], piece: [6, 20] },
    uses: ["সালোয়ার-কামিজ", "ফ্রক", "গাউন", "কুশন কভার", "স্কার্ট"], why: "৩ ও ৫ নম্বর কয়েল, ক্লোজড ও লুকানো চেইন (৬ থেকে ২২ ইঞ্চি)" },
  { id: "acc_zipper_metal", cat: "acc", unit: "kg", units: ["kg", "gross", "dozen", "piece"], kinds: "zipper_metal",
    bn: "মেটাল ও জ্যাকেটের চেইন", short: "চেইন", en: "Metal and jacket zippers", weight: "heavy",
    prices: { kg: [250, 450], gross: [1800, 3800], dozen: [150, 300], piece: [15, 40] },
    uses: ["জিন্স প্যান্ট", "গ্যাবার্ডিন প্যান্ট", "জ্যাকেট", "হুডি", "ব্যাগ"], why: "৮ ও ১০ নম্বর ব্রাস, ওপেন-এন্ড জ্যাকেট চেইন" },
  { id: "acc_zipper_roll", cat: "acc", unit: "kg", units: ["kg", "roll", "dozen", "gaz"], unitBn: { dozen: "ডজন গজ" }, unitHint: { roll: "১০০ গজ" },
    bn: "রোল চেইন ও রানার", short: "রোল চেইন", en: "Zipper by the roll, and runners", weight: "heavy",
    prices: { kg: [200, 350], roll: [500, 1000], dozen: [65, 130], gaz: [6, 15] },
    uses: ["স্কুল ব্যাগ", "ট্রাভেল ব্যাগ", "তোশকের কভার", "বালিশের কভার"], why: "মিটার বা গজ হিসেবে কেটে ইচ্ছামতো ব্যবহার করা যায়; রানার ডজন ১৫–৩০ টাকা" },
  { id: "acc_thread", cat: "acc", unit: "kg", units: ["kg", "gross", "dozen", "cone"], unitBn: { dozen: "বক্স" }, unitHint: { dozen: "১২ কোন", gross: "১৪৪ কোন" },
    bn: "সেলাই সুতা", short: "সুতা", en: "Sewing thread", weight: "medium",
    prices: { kg: [220, 380], gross: [4000, 6900], dozen: [360, 695], cone: [30, 60] },
    uses: ["সেলাই", "এমব্রয়ডারি", "নকশি কাঁথা"], why: "৫০/২ স্পান পলিয়েস্টার ও কটন কোন (৩,০০০ মিটার); বক্সে কিনলে কোনে ১০–১৫ টাকা কম" },
  { id: "acc_lace", cat: "acc", unit: "gaz", units: ["gaz", "kg", "roll", "dozen"], kinds: "lace", unitBn: { dozen: "ডজন গজ" }, unitHint: { roll: "১৮–২০ গজ" },
    bn: "লেস", short: "লেস", en: "Lace and piping", weight: "light",
    prices: { gaz: [10, 40], kg: [200, 500], roll: [150, 600], dozen: [100, 320] },
    uses: ["থ্রি-পিস", "কামিজ", "ওড়না", "শাড়ির পাড়", "বাচ্চাদের ফ্রক", "ব্লাউজ"], why: "সুতি, কুরুশ, নেট, জরি ও কারচুপি লেস" },
  { id: "acc_label", cat: "acc", unit: "kg", bn: "লেবেল/ট্যাগ", short: "লেবেল", en: "Labels", weight: "light",
    uses: ["ব্র্যান্ড লেবেল", "সাইজ ট্যাগ"], why: "রেডিমেড পোশাকে লাগে" },
  { id: "scrap_small", cat: "scrap", unit: "kg", units: ["kg", "bosta"], kinds: "fibre", bn: "ছোট চিন্দি (গুড়া ঝুট)", en: "Small scraps", weight: "medium",
    prices: { kg: [15, 40], bosta: [375, 1000] },
    uses: ["বালিশ-তোশকের ভরাট", "কুশন", "পুতুল ও সফট টয়", "প্যাকিং"], why: "একদম ছোট টুকরো, তুলার বদলে ভরাটে লাগে; রং বা কাপড়ে দাম বদলায় না" },
  { id: "scrap_mid", cat: "scrap", unit: "kg", units: ["kg", "bosta"], kinds: "fibre", bn: "মাঝারি চিন্দি", en: "Medium scraps", weight: "medium",
    prices: { kg: [45, 90], bosta: [1125, 2250] },
    uses: ["মেশিন মোছা", "পাপোশ", "ঝাড়ন", "গ্যারেজ-ওয়ার্কশপ"], why: "হাতের তালুর মাপের টুকরো" },
  { id: "scrap_big", cat: "scrap", unit: "kg", units: ["kg", "bosta"], kinds: "fibre", bn: "বড় প্যানেল চিন্দি", en: "Large panel scraps", weight: "medium",
    prices: { kg: [100, 180], bosta: [2500, 3500] },
    uses: ["জোড়াতালি দিয়ে বাচ্চাদের জামা", "নকশিকাঁথা", "কুশন কভার", "পাপোশ", "পকেট ও পাইপিং"], why: "বড় ও চওড়া কাটিং পিস; কাঁথা ও জোড়াতালিতে কাঁচামালের খরচ অর্ধেকের নিচে নামে" },
  { id: "scrap_white", cat: "scrap", unit: "kg", units: ["kg", "bosta"], bn: "সাদা সুতির চিন্দি", en: "White cotton chindi (wiping rags)", weight: "medium",
    prices: { kg: [110, 230], bosta: [2750, 5750] },
    uses: ["মেশিন মোছা", "প্রিন্টিং প্রেস", "ওয়ার্কশপ", "রপ্তানির ওয়াইপিং র‍্যাগ"], why: "রং ওঠে না, তেল-কালি ভালো মোছে; সাধারণ চিন্দির ২ থেকে ৩ গুণ দাম" }
].map(x => ({ ...x, kg: x.prices?.[x.unit] || null })); // kg: the price range in the item's own unit, as for fabrics

// How an item is counted. unitBn / unitHint on an item rename a unit for it ("বক্স (১২ কোন)" for thread).
export const UNIT_BN = { kg: "কেজি", gaz: "গজ", gross: "গ্রোস", dozen: "ডজন", piece: "পিস", cone: "কোন", roll: "রোল", bosta: "বস্তা" };
const UNIT_HINT = { gross: "১৪৪ পিস", dozen: "১২ পিস", bosta: "২৫–৩০ কেজি" };
export const unitsOf = item => item?.units || [item?.unit || "kg"];
export const unitName = (item, u) => item?.unitBn?.[u] || UNIT_BN[u] || UNIT_BN.kg;
export const unitHint = (item, u) => item?.unitHint?.[u] ?? (item?.unitBn?.[u] ? "" : UNIT_HINT[u] || "");
// Tk range for one item, sold by one unit, of one kind (a kind may have its own prices)
export function priceRange(item, unit, kindId) {
  const u = unit || item?.unit;
  const k = kindById(item, kindId);
  const r = k?.prices?.[u] || item?.prices?.[u] || (u === item?.unit ? item?.kg : null);
  return r ? { lo: r[0], hi: r[1], openHigh: !!k?.openHigh } : null;
}
// How many kg a quantity is, for the jhut-saved totals: kg as is, a bosta as 25 kg (the low end of 25-30),
// anything counted in pieces, gross, gaz or cones does not count as kilos
export const kgEquiv = x => { const u = x.unit || itemById(x.fabricId)?.unit || "kg"; const q = Number(x.qty ?? x.kg) || 0; return u === "kg" ? q : u === "bosta" ? q * 25 : 0; };

// What kind it is, where the kind matters to buyers. pre goes before the short name ("নারিকেলের" + "বোতাম");
// words are what buyers type or say.
export const KINDS = {
  button: [
    { id: "plastic", bn: "প্লাস্টিক", pre: "প্লাস্টিকের", words: ["প্লাস্টিক", "plastic", "শার্টের বোতাম", "shirt button"] },
    { id: "pearl", bn: "পার্ল", pre: "পার্ল", words: ["পার্ল", "pearl", "ঝিনুক"], prices: { gross: [350, 600] } },
    { id: "coconut", bn: "নারিকেল", pre: "নারিকেলের", words: ["নারিকেল", "নারকেল", "narikel", "narkel", "coconut"] },
    { id: "wood", bn: "কাঠ", pre: "কাঠের", words: ["কাঠ", "kath", "wood"] }
  ],
  button_metal: [
    { id: "shank", bn: "মেটাল/শ্যাংক", pre: "মেটালের", words: ["মেটাল", "ধাতু", "metal", "শ্যাংক", "shank", "জিন্সের বোতাম", "jeans button"] },
    { id: "snap", bn: "স্ন্যাপ/রিভেট", pre: "স্ন্যাপ", words: ["স্ন্যাপ", "প্রেস", "রিভেট", "snap", "press", "rivet", "kotkoti", "কটকটি"] },
    { id: "fancy", bn: "পাথর/ফ্যান্সি", pre: "ফ্যান্সি", words: ["পাথর", "ফ্যান্সি", "fancy", "stone"], prices: { gross: [1200, 1200] }, openHigh: true }
  ],
  zipper: [
    { id: "nylon", bn: "নাইলন কয়েল", pre: "নাইলন", words: ["নাইলন", "কয়েল", "nylon", "coil"] },
    { id: "invisible", bn: "ইনভিজিবল", pre: "ইনভিজিবল", words: ["ইনভিজিবল", "লুকানো", "invisible", "hidden"] }
  ],
  zipper_metal: [
    { id: "brass", bn: "মেটাল/ব্রাস", pre: "মেটাল", words: ["মেটাল", "ব্রাস", "ধাতু", "metal", "brass"] },
    { id: "jacket", bn: "জ্যাকেট (ওপেন-এন্ড)", pre: "জ্যাকেটের", words: ["জ্যাকেট", "ওপেন", "jacket", "open end"] }
  ],
  lace: [
    { id: "plain", bn: "সুতি/কুরুশ/নেট", pre: "", words: ["কুরুশ", "crochet", "নেট লেস"] },
    { id: "heavy", bn: "জরি/কারচুপি", pre: "কারচুপি", words: ["জরি", "কারচুপি", "zari", "karchupi", "ভারী"], prices: { gaz: [60, 180] }, openHigh: true }
  ],
  fibre: [
    { id: "cotton", bn: "সুতি", pre: "সুতির", words: ["সুতি", "cotton", "suti"] },
    { id: "poly", bn: "পলিয়েস্টার", pre: "পলিয়েস্টারের", words: ["পলিয়েস্টার", "পলি", "polyester", "poly"] },
    { id: "knit", bn: "নিট (গেঞ্জি)", pre: "নিটের", words: ["নিট", "গেঞ্জি", "knit", "genji"] },
    { id: "mix", bn: "মিক্স", pre: "মিক্স", words: ["মিক্স", "মিশানো", "mix", "mixed"] }
  ]
};
export const kindsOf = item => KINDS[item?.kinds] || [];
export const kindById = (item, id) => kindsOf(item).find(k => k.id === id) || null;
// The name buyers see: "নারিকেলের বোতাম", "সুতির বড় প্যানেল চিন্দি", or just the item name
export const fullName = (item, kindId) => { const k = kindById(item, kindId); return k && k.pre ? k.pre + " " + (item.short || item.bn) : item?.bn || ""; };
// Which kinds a search mentions, e.g. "নারিকেলের বোতাম" -> button:coconut
export function kindsInText(text) {
  const s = (text || "").toLowerCase();
  const out = [];
  for (const [group, list] of Object.entries(KINDS)) for (const k of list) if (k.words.some(w => s.includes(w))) out.push(group + ":" + k.id);
  return out;
}
export const CATS = [
  { id: "fabric", bn: "কাপড়" }, { id: "acc", bn: "এক্সেসরিজ" }, { id: "scrap", bn: "চিন্দি/ছাঁট" }
];
// Everything a listing can be: fabrics (cat "fabric") plus accessories and scraps
export const items = [...fabrics.map(f => ({ ...f, cat: "fabric", unit: "kg" })), ...extras];
export const unitOf = l => { const it = itemById(l.fabricId); return unitName(it, l.unit || it?.unit || "kg"); };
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
