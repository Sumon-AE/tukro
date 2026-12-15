// Tukro's own price engine. No outside AI: it learns the going rate for each item from
//   1. our field research (the price ranges 68 Mirpur shops told us), used as the starting belief, and
//   2. every finished deal (the strongest signal: what buyers really paid) and every live listing
//      (asking prices), weighted by how recent, how close the area, and adjusted for piece size and grade.
// The more real listings there are, the more the app trusts them over the field survey.
import { itemById, priceRange, kindById } from "../data/fabrics.js";
import { bn } from "./bn.js";

const DAY = 86400;
const PRIOR_WEIGHT = 3;      // the field survey counts like 3 fresh, same-area listings
const HALF_LIFE_DAYS = 14;   // a listing two weeks old counts half as much
const OTHER_AREA = 0.6;      // a listing from another area counts a bit less
const TRADE_WEIGHT = 2;      // a price someone actually paid counts twice an asking price

// How piece size and grade move the price (same model as the field-survey hint):
// position inside the shop's low-high range.
const SIZE_POS = { than: 0.6, large: 0.35, small: 0.1 };
const GRADE_ADJ = { A: 0.15, B: 0, C: -0.1 };
function position(item, size, grade) {
  const pos = item.cat !== "fabric" ? 0.4 : SIZE_POS[size] ?? 0.3;
  return Math.min(1, Math.max(0, pos + (GRADE_ADJ[grade] ?? 0)));
}
const areaKey = a => (a || "").replace(/[\s\-–,।]/g, "").replace(/[০-৯0-9]+$/, ""); // "মিরপুর ১০" and "মিরপুর-১১" -> "মিরপুর"

function weightedQuantile(pairs, q) { // pairs: [value, weight], sorted by value
  const total = pairs.reduce((s, [, w]) => s + w, 0);
  let acc = 0;
  for (const [v, w] of pairs) { acc += w; if (acc >= q * total) return v; }
  return pairs.length ? pairs[pairs.length - 1][0] : null;
}

/**
 * The going rate for one item, adjusted to this seller's size, grade and area.
 * Returns { mid, low, high, n, field, why } or null when we know nothing about the item.
 */
export function marketPrice(itemId, { listings = [], trades = [], size = "large", grade = "B", area = "", now = Date.now() / 1000, excludeId, unit, kind } = {}) {
  const item = itemById(itemId);
  const u = unit || item?.unit;
  const range = item && priceRange(item, u, kind);
  if (!range) return null; // no field data for this item in this unit: no price, rather than a made-up one
  // Only compare like with like: the same unit, and for kinds with their own prices (pearl buttons) the same kind
  const own = k => !!kindById(item, k)?.prices?.[u];
  const sameUnit = x => (x.unit || item.unit) === u && own(x.kind) === own(kind) && (!own(kind) || x.kind === kind);
  const { lo, hi } = range, span = Math.max(hi - lo, lo * 0.3); // a floor-only range ("১,২০০+") still gets a band
  const me = position(item, size, grade);
  const fieldMid = range.openHigh ? lo : lo + span * me; // only a floor known: start at the floor

  // Each listing's price, moved to this seller's size and grade
  const point = (l, base) => {
    const shifted = l.price + span * (me - position(item, l.size, l.grade));
    const age = Math.max(0, (now - (l.createdAt?.seconds || now)) / DAY);
    return [shifted, base * Math.pow(0.5, age / HALF_LIFE_DAYS) * (area && areaKey(l.area) !== areaKey(area) ? OTHER_AREA : 1), base > 1];
  };
  const sold = trades.filter(t => t.fabricId === itemId && t.price > 0 && sameUnit(t));
  let pts = [...sold.map(t => point(t, TRADE_WEIGHT)),
    ...listings.filter(l => l.fabricId === itemId && l.price > 0 && l.id !== excludeId && sameUnit(l)).map(l => point(l, 1))];
  // Ignore wild prices: more than 3 median absolute deviations from the median
  if (pts.length >= 4) {
    const vals = pts.map(p => p[0]).sort((a, b) => a - b), med = vals[vals.length >> 1];
    const mad = [...vals].map(v => Math.abs(v - med)).sort((a, b) => a - b)[vals.length >> 1] || span * 0.1;
    pts = pts.filter(([v]) => Math.abs(v - med) <= 3 * mad);
  }
  const wSum = pts.reduce((s, [, w]) => s + w, 0);
  const mid = (PRIOR_WEIGHT * fieldMid + pts.reduce((s, [v, w]) => s + v * w, 0)) / (PRIOR_WEIGHT + wSum);

  // Spread: the survey's band, narrowed towards the listings' own middle half as evidence grows
  const trust = wSum / (PRIOR_WEIGHT + wSum);
  const band = span * 0.15;
  let low = mid - band, high = mid + band;
  if (pts.length >= 3) {
    const sorted = pts.sort((a, b) => a[0] - b[0]);
    const q1 = weightedQuantile(sorted, 0.25), q3 = weightedQuantile(sorted, 0.75);
    low = (1 - trust) * low + trust * Math.min(q1, mid);
    high = (1 - trust) * high + trust * Math.max(q3, mid);
  }
  const src = u === "kg" || item.cat === "fabric" ? "মিরপুরের ফিল্ড রিসার্চ" : "মিরপুর আর গুলিস্তান-চকবাজারের পাইকারি দর যাচাই";
  const step = span < 10 ? 0.5 : span < 100 ? 5 : 10, r = v => Math.round(v / step) * step;
  const n = pts.length, nSold = pts.filter(p => p[2]).length, nList = n - nSold;
  const parts = [nSold && `${bn(nSold)}টা আসল বিক্রি`, nList && `${bn(nList)}টা লিস্টিং`].filter(Boolean).join(" আর ");
  return {
    mid: r(mid), low: range.openHigh ? r(lo) : r(Math.max(lo * 0.8, low)), high: r(high), n, nSold, trust, openHigh: range.openHigh,
    why: (n ? `${src}, সাথে অ্যাপের ${parts} থেকে` : `${src} থেকে`)
  };
}

/**
 * Is this asking price fair? "low" protects the seller from underselling,
 * "high" warns that it may sell slowly. Buyers see "deal" on cheap listings.
 */
export function priceCheck(price, m, unit = "কেজি") {
  if (!m || !(price > 0)) return null;
  const r = price / m.mid;
  if (r < 0.75) return { level: "low", loss: m.mid - price, text: `বাজারদরের চেয়ে অনেক কম। ন্যায্য দাম প্রায় ৳${bn(m.mid)}, আপনি প্রতি ${unit} ৳${bn(m.mid - price)} কম পাচ্ছেন।` };
  if (r > 1.3 && !m.openHigh) return { level: "high", text: `বাজারদরের চেয়ে বেশি (ন্যায্য প্রায় ৳${bn(m.mid)})। বিক্রি হতে দেরি হতে পারে।` };
  return { level: "fair", text: "ন্যায্য দাম" };
}
// "কম দাম" only when it is really cheaper: under the usual low end and at least 10% below the middle
export const isDeal = (l, m) => !!m && l.price <= m.low && l.price <= m.mid * 0.9;
