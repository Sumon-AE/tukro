// Data layer: listings, orders and user profiles.
// Firestore when Firebase is configured, otherwise browser storage (local mode).
import { db, isLive } from "./firebase";
import {
  collection, addDoc, doc, setDoc, getDoc, updateDoc, onSnapshot, query, orderBy, where,
  serverTimestamp, runTransaction, increment, getDocs, deleteDoc
} from "firebase/firestore";
import { feeOf } from "./fee.js";
import { unitPrice } from "./qty.js";

export const ORDER_STEPS = ["অনুরোধ পাঠানো", "বিক্রেতা গ্রহণ করেছেন", "কুরিয়ারে পাঠানো", "ক্রেতা বুঝে পেয়েছেন", "টাকা পৌঁছেছে, সম্পন্ন"];

// Firestore errors in plain Bangla (our own messages, like "এত পরিমাণ আর নেই", pass through)
export function friendly(e) {
  const c = e?.code || "";
  if (c === "permission-denied") return "অনুমতি নেই। লগআউট করে আবার লগইন করে দেখুন।";
  if (c === "unavailable" || c === "deadline-exceeded") return "ইন্টারনেট সংযোগ দেখুন, তারপর আবার চেষ্টা করুন।";
  if (c) return "কাজটা হয়নি। আবার চেষ্টা করুন।";
  return e?.message || "কাজটা হয়নি। আবার চেষ্টা করুন।";
}

/* ---------- local mode ---------- */
const LS = "tukro-local-v1";
const subs = new Set();
function readLocal() {
  const empty = { listings: [], orders: [], users: {}, wants: [], trades: [], ratings: [] };
  try { return { ...empty, ...JSON.parse(localStorage.getItem(LS)) }; }
  catch { return empty; }
}
function writeLocal(d) { try { localStorage.setItem(LS, JSON.stringify(d)); } catch {} subs.forEach(f => f()); }
const lid = () => Math.random().toString(36).slice(2, 10);

/* ---------- profiles ---------- */
export async function getProfile(uid) {
  if (!isLive) return readLocal().users[uid] || null;
  const s = await getDoc(doc(db, "users", uid));
  return s.exists() ? s.data() : null;
}
export async function saveProfile(uid, p) {
  if (!isLive) { const d = readLocal(); d.users[uid] = { ...d.users[uid], ...p, uid }; writeLocal(d); return; }
  await setDoc(doc(db, "users", uid), { ...p, uid, updatedAt: serverTimestamp() }, { merge: true });
}

// Before an account is deleted: remove the profile and take the person's listings off the market.
// Past orders and deals stay, because the other side of each deal still needs its record.
export async function removeMyData(uid) {
  if (!isLive) {
    const d = readLocal(); delete d.users[uid];
    d.listings.forEach(l => { if (l.sellerId === uid) l.kgLeft = 0; });
    d.wants = (d.wants || []).filter(w => w.buyerId !== uid); writeLocal(d); return;
  }
  // all three at once, so deleting an account takes one short wait, not three in a row
  await Promise.all([
    getDocs(query(collection(db, "listings"), where("sellerId", "==", uid)))
      .then(mine => Promise.all(mine.docs.map(x => updateDoc(x.ref, { kgLeft: 0 })))),
    getDocs(query(collection(db, "wants"), where("buyerId", "==", uid)))
      .then(wants => Promise.all(wants.docs.map(x => deleteDoc(x.ref)))),
    deleteDoc(doc(db, "users", uid))
  ]);
}

/* ---------- listings ---------- */
export function watchListings(cb) {
  if (!isLive) { const f = () => cb(readLocal().listings.filter(l => l.kgLeft > 0)); f(); subs.add(f); return () => subs.delete(f); }
  const q = query(collection(db, "listings"), where("kgLeft", ">", 0));
  // "estimate": a brand-new order gets its time straight away instead of a blank one, so it never jumps in the list
  return onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }))
    .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))));
}
export async function addListing(l) {
  const rec = { ...l, kgLeft: l.kg, status: "open" };
  if (!isLive) { const d = readLocal(); d.listings.unshift({ ...rec, id: lid(), createdAt: { seconds: Date.now() / 1000 } }); writeLocal(d); return; }
  await addDoc(collection(db, "listings"), { ...rec, createdAt: serverTimestamp() });
}

/* ---------- orders ---------- */
export function watchOrders(uid, field, cb) {
  if (!isLive) { const f = () => cb(readLocal().orders.filter(o => o[field] === uid)); f(); subs.add(f); return () => subs.delete(f); }
  const q = query(collection(db, "orders"), where(field, "==", uid));
  // "estimate": a brand-new order gets its time straight away instead of a blank one, so it never jumps in the list
  return onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }))
    .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))));
}
// Placing an order reserves the kilograms in the same transaction, so two buyers cannot buy the same stock
export async function placeOrder(listing, buyer, qty, pay) {
  const price = unitPrice(listing, qty), off = listing.price - price;   // the seller's bulk discount, if reached
  const o = {
    listingId: listing.id, sellerId: listing.sellerId, sellerName: listing.shop || listing.sellerName,
    sellerPhone: listing.phone || "", buyerPhone: buyer.phone || "", buyerArea: buyer.area || "",
    buyerId: buyer.uid, buyerName: buyer.shop || buyer.name, fabricId: listing.fabricId, fabricBn: listing.fabricBn,
    color: listing.color, thumb: listing.thumb || null, qty, price, off, listPrice: listing.price, total: qty * price, fee: feeOf(qty * price), pay, status: 0,
    size: listing.size || null, grade: listing.grade || null, area: listing.area || "", unit: listing.unit || "kg", kind: listing.kind || null
  };
  if (!isLive) {
    const d = readLocal(); const l = d.listings.find(x => x.id === listing.id);
    if (!l || l.kgLeft < qty) throw new Error("এত পরিমাণ আর নেই");
    const id = lid(); l.kgLeft -= qty; d.orders.unshift({ ...o, id, createdAt: { seconds: Date.now() / 1000 } }); writeLocal(d); return id;
  }
  const oref = doc(collection(db, "orders")); // the id is known now, so an online payment can follow
  await runTransaction(db, async t => {
    const ref = doc(db, "listings", listing.id);
    const s = await t.get(ref);
    if (!s.exists() || s.data().kgLeft < qty) throw new Error("এত পরিমাণ আর নেই");
    t.update(ref, { kgLeft: increment(-qty) });
    t.set(oref, { ...o, createdAt: serverTimestamp() });
  });
  return oref.id;
}
// local mode only: the payment "went through"
export function markPaidLocal(id) { const d = readLocal(); const x = d.orders.find(y => y.id === id); if (x) { x.paid = true; x.paidAt = { seconds: Date.now() / 1000 }; } writeLocal(d); }
// The seller turns down a new order: the order closes and the stock goes back on the listing
export async function declineOrder(order) {
  if (!isLive) {
    const d = readLocal(); const x = d.orders.find(y => y.id === order.id); const l = d.listings.find(y => y.id === order.listingId);
    if (x) { x.status = -1; x.atOff = { seconds: Date.now() / 1000 }; } if (l) l.kgLeft += order.qty; writeLocal(d); return;
  }
  await runTransaction(db, async t => {
    const ref = doc(db, "listings", order.listingId);
    const s = await t.get(ref);
    if (s.exists()) t.update(ref, { kgLeft: increment(order.qty) });
    t.update(doc(db, "orders", order.id), { status: -1, atOff: serverTimestamp() });
  });
}
// the courier details a seller gives when shipping: which courier (its name, if "other"), and a tracking link or number
const shipFields = x => ({
  courier: String(x.courier || "").slice(0, 30), courierName: x.courier === "other" ? String(x.courierName || "").trim().slice(0, 30) : "",
  trackNo: String(x.trackNo || "").slice(0, 40), trackUrl: /^https:\/\//.test(x.trackUrl || "") ? String(x.trackUrl).slice(0, 300) : ""
});
// while the goods are on the way, the seller can add or correct the courier details
export async function updateShipping(order, extra) {
  const ship = shipFields(extra);
  if (!isLive) { const d = readLocal(); const x = d.orders.find(y => y.id === order.id); if (x) Object.assign(x, ship); writeLocal(d); return; }
  await updateDoc(doc(db, "orders", order.id), ship);
}
// extra: when the seller ships (step 1 -> 2), which courier and its tracking link or number, so the buyer can follow it
export async function advanceOrder(order, extra = {}) {
  const status = Math.min(order.status + 1, ORDER_STEPS.length - 1);
  const ship = status === 2 ? shipFields(extra) : {};
  if (!isLive) { const d = readLocal(); const x = d.orders.find(y => y.id === order.id); if (x) { Object.assign(x, ship); x.status = status; x["at" + status] = { seconds: Date.now() / 1000 }; } writeLocal(d); }
  else await updateDoc(doc(db, "orders", order.id), { status, [`at${status}`]: serverTimestamp(), ...ship });
  // The jhut has been reused once the buyer has it in hand: that is when it counts for "আজ কত কেজি ঝুট",
  // for everyone, and teaches the price engine. An order that reached that step before this rule is counted when
  // it closes. The trade is filed under the order's own id, so one order is never counted twice.
  if (status >= 3) await addTrade(order).catch(() => {});
}

/* ---------- trades: finished deals, public and anonymous, the price engine's strongest signal ---------- */
async function addTrade(o) {
  const t = { sellerId: o.sellerId, buyerId: o.buyerId || null, fabricId: o.fabricId, price: o.listPrice || o.price, qty: o.qty, size: o.size || null, grade: o.grade || null, area: o.area || "", unit: o.unit || "kg", kind: o.kind || null };
  if (!isLive) { const d = readLocal(); if (d.trades.some(x => x.id === o.id)) return; d.trades.unshift({ ...t, id: o.id, createdAt: { seconds: Date.now() / 1000 } }); writeLocal(d); return; }
  const ref = doc(db, "trades", o.id);
  if ((await getDoc(ref)).exists()) return;                    // already counted
  await setDoc(ref, { ...t, createdAt: serverTimestamp() });
}
export function watchTrades(cb) {
  if (!isLive) { const f = () => cb(readLocal().trades); f(); subs.add(f); return () => subs.delete(f); }
  // "estimate": a sale just made counts today at once, on every phone, not only after the server's clock answers
  return onSnapshot(collection(db, "trades"), s => cb(s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }))), () => cb([]));
}

/* ---------- ratings: once the goods are in hand, the buyer gives the seller 1 to 5 stars ---------- */
// One rating per order, filed under the order's id; the buyer can change it later. Everyone can read them, so
// every listing can show its seller's average.
export async function rateOrder(order, stars) {
  const r = { sellerId: order.sellerId, buyerId: order.buyerId, stars: Math.max(1, Math.min(5, Math.round(stars))) };
  if (!isLive) { const d = readLocal(); d.ratings = (d.ratings || []).filter(x => x.id !== order.id); d.ratings.unshift({ ...r, id: order.id, createdAt: { seconds: Date.now() / 1000 } }); writeLocal(d); return; }
  await setDoc(doc(db, "ratings", order.id), { ...r, createdAt: serverTimestamp() });
}
export function watchRatings(cb) {
  if (!isLive) { const f = () => cb(readLocal().ratings || []); f(); subs.add(f); return () => subs.delete(f); }
  return onSnapshot(collection(db, "ratings"), s => cb(s.docs.map(d => ({ id: d.id, ...d.data() }))), () => cb([]));
}

/* ---------- wants: what buyers are looking for and could not find yet ---------- */
export function watchWants(cb) {
  if (!isLive) { const f = () => cb(readLocal().wants.filter(w => w.open)); f(); subs.add(f); return () => subs.delete(f); }
  const q = query(collection(db, "wants"), where("open", "==", true));
  // "estimate": a brand-new order gets its time straight away instead of a blank one, so it never jumps in the list
  return onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }))), () => cb([]));
}
export async function addWant(w) {
  const rec = { ...w, open: true };
  if (!isLive) { const d = readLocal(); d.wants.unshift({ ...rec, id: lid(), createdAt: { seconds: Date.now() / 1000 } }); writeLocal(d); return; }
  await addDoc(collection(db, "wants"), { ...rec, createdAt: serverTimestamp() });
}
export async function closeWant(id) {
  if (!isLive) { const d = readLocal(); const w = d.wants.find(x => x.id === id); if (w) w.open = false; writeLocal(d); return; }
  await updateDoc(doc(db, "wants", id), { open: false });
}
