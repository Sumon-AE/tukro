// Tukro's own matching engine: which listing suits a buyer best, and which buyers are waiting
// for what a seller has. Plain rules on our own data; no outside AI.
import { itemById } from "../data/fabrics.js";
import { marketPrice } from "./market.js";

const city = a => (a || "").replace(/[\s\-–,।]/g, "").replace(/[০-৯0-9]+$/, "");
const GRADE_FIT = { A: 1, B: 0.7, C: 0.4 };

/**
 * Score 0..1 for how well a listing fits what the buyer wants, with the reasons in Bangla.
 * fit: how well the item suits the product (1 = best match from search), area: same area is best,
 * price: cheaper than the going rate is better, grade, and enough quantity for the order.
 */
export function scoreListing(l, { fabricIds = [], area = "", qty = 10, listings = [], trades = [] }) {
  const why = [];
  const idx = fabricIds.indexOf(l.fabricId);
  const fit = fabricIds.length ? (idx < 0 ? 0 : 1 - idx / (fabricIds.length + 1)) : 0.6;
  const near = !area ? 0.5 : l.area === area ? 1 : city(l.area) === city(area) ? 0.7 : 0.3;
  if (near >= 0.7 && area) why.push(l.area === area ? "আপনার এলাকায়" : "কাছাকাছি");
  const m = marketPrice(l.fabricId, { listings, trades, size: l.size, grade: l.grade, area: l.area, excludeId: l.id });
  const cheap = m ? Math.max(0, Math.min(1, 0.5 + (m.mid - l.price) / m.mid * 2)) : 0.5;
  if (m && l.price <= m.low) why.push("বাজারদরের চেয়ে কম");
  const grade = GRADE_FIT[l.grade] ?? 0.7;
  if (l.grade === "A" && itemById(l.fabricId)?.cat === "fabric") why.push("মান A");
  const enough = l.kgLeft >= qty ? 1 : l.kgLeft / qty;
  const score = 0.4 * fit + 0.2 * near + 0.2 * cheap + 0.1 * grade + 0.1 * enough;
  return { score, why };
}

/** Rank listings for a buyer; the best gets best: true */
export function rankListings(listings, opts) {
  const all = opts.listings || listings;
  const ranked = listings.map(l => ({ l, ...scoreListing(l, { ...opts, listings: all }) })).sort((a, b) => b.score - a.score);
  if (ranked.length > 1 && ranked[0].score > 0.55) ranked[0].best = true;
  return ranked;
}

/** Open buyer wants that a seller's item could fill */
export function wantsFor(itemId, wants, uid) {
  const w = wants.filter(x => x.open && x.buyerId !== uid && (x.fabricIds || []).includes(itemId));
  return { count: w.length, qty: w.reduce((s, x) => s + (Number(x.qty) || 0), 0), wants: w };
}

/** Listings that arrived for a buyer's want (newer than the want, matching item, enough stock left) */
export function matchesForWant(want, listings) {
  const since = want.createdAt?.seconds || 0;
  return listings.filter(l => (want.fabricIds || []).includes(l.fabricId) && l.sellerId !== want.buyerId
    && (l.createdAt?.seconds || 0) >= since && l.kgLeft > 0);
}

/** Demand board for sellers: what buyers are waiting for, most wanted first */
export function demandBoard(wants, uid) {
  const by = {};
  wants.filter(w => w.open && w.buyerId !== uid).forEach(w => (w.fabricIds || []).slice(0, 2).forEach(id => {
    by[id] = by[id] || { id, buyers: new Set(), qty: 0, products: new Set() };
    by[id].buyers.add(w.buyerId); by[id].qty += Number(w.qty) || 0; if (w.query) by[id].products.add(w.query);
  }));
  return Object.values(by).map(d => ({ ...d, buyers: d.buyers.size, products: [...d.products] }))
    .sort((a, b) => b.buyers - a.buyers || b.qty - a.qty);
}
