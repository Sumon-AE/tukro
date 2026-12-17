// How far a buyer can trust a seller, from the app's own records only (no paperwork is checked):
// the average of buyers' star ratings, how many sales reached a buyer, and a "বিশ্বস্ত বিক্রেতা" badge once a
// seller has at least 3 such sales and an average of 4 stars or more.
export const TRUST_RULE = "অন্তত ৩ বার মাল ক্রেতার হাতে পৌঁছেছে, আর গড় রেটিং ৪ তারা বা বেশি";
export function trustOf(sellerId, ratings = [], trades = []) {
  const mine = ratings.filter(r => r.sellerId === sellerId && r.stars >= 1);
  const count = mine.length;
  const avg = count ? mine.reduce((n, r) => n + r.stars, 0) / count : 0;
  const deals = trades.filter(t => t.sellerId === sellerId).length;
  return { avg, count, deals, trusted: deals >= 3 && count >= 1 && avg >= 4 };
}
// every seller at once, for a list of listings
export function trustMap(ratings = [], trades = []) {
  const ids = new Set([...ratings.map(r => r.sellerId), ...trades.map(t => t.sellerId)]);
  const m = {};
  ids.forEach(id => { m[id] = trustOf(id, ratings, trades); });
  return m;
}
