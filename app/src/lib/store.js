// Data layer: listings, orders and user profiles.
// Firestore when Firebase is configured, otherwise browser storage (local mode).
import { db, isLive } from "./firebase";
import {
  collection, addDoc, doc, setDoc, getDoc, updateDoc, onSnapshot, query, orderBy, where,
  serverTimestamp, runTransaction, increment
} from "firebase/firestore";

export const ORDER_STEPS = ["অনুরোধ পাঠানো", "বিক্রেতা গ্রহণ করেছেন", "কুরিয়ারে পাঠানো", "ক্রেতা বুঝে পেয়েছেন", "টাকা পৌঁছেছে, সম্পন্ন"];

/* ---------- local mode ---------- */
const LS = "tukro-local-v1";
const subs = new Set();
function readLocal() {
  try { return JSON.parse(localStorage.getItem(LS)) || { listings: [], orders: [], users: {} }; }
  catch { return { listings: [], orders: [], users: {} }; }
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
  if (!isLive) { const d = readLocal(); d.users[uid] = { ...p, uid }; writeLocal(d); return; }
  await setDoc(doc(db, "users", uid), { ...p, uid, updatedAt: serverTimestamp() }, { merge: true });
}

/* ---------- listings ---------- */
export function watchListings(cb) {
  if (!isLive) { const f = () => cb(readLocal().listings.filter(l => l.kgLeft > 0)); f(); subs.add(f); return () => subs.delete(f); }
  const q = query(collection(db, "listings"), where("kgLeft", ">", 0));
  return onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data() }))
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
  return onSnapshot(q, s => cb(s.docs.map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))));
}
// Placing an order reserves the kilograms in the same transaction, so two buyers cannot buy the same stock
export async function placeOrder(listing, buyer, qty, pay) {
  const o = {
    listingId: listing.id, sellerId: listing.sellerId, sellerName: listing.shop || listing.sellerName,
    buyerId: buyer.uid, buyerName: buyer.shop || buyer.name, fabricId: listing.fabricId, fabricBn: listing.fabricBn,
    color: listing.color, thumb: listing.thumb || null, qty, price: listing.price, total: qty * listing.price, pay, status: 0
  };
  if (!isLive) {
    const d = readLocal(); const l = d.listings.find(x => x.id === listing.id);
    if (!l || l.kgLeft < qty) throw new Error("এত কেজি আর নেই");
    l.kgLeft -= qty; d.orders.unshift({ ...o, id: lid(), createdAt: { seconds: Date.now() / 1000 } }); writeLocal(d); return;
  }
  await runTransaction(db, async t => {
    const ref = doc(db, "listings", listing.id);
    const s = await t.get(ref);
    if (!s.exists() || s.data().kgLeft < qty) throw new Error("এত কেজি আর নেই");
    t.update(ref, { kgLeft: increment(-qty) });
    t.set(doc(collection(db, "orders")), { ...o, createdAt: serverTimestamp() });
  });
}
export async function advanceOrder(order) {
  const status = Math.min(order.status + 1, ORDER_STEPS.length - 1);
  if (!isLive) { const d = readLocal(); const x = d.orders.find(y => y.id === order.id); if (x) x.status = status; writeLocal(d); return; }
  await updateDoc(doc(db, "orders", order.id), { status, [`at${status}`]: serverTimestamp() });
}
