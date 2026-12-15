// The inbox: news for this person, worked out from the orders, wants and listings the app already
// watches live, so nothing extra is stored and nothing can be missed. To avoid noise, wants are summed
// up per item per day for sellers, and new listings per want for buyers (never one note per listing).
import { itemById, unitName, fullName } from "../data/fabrics.js";
import { num, money } from "./bn.js";
import { qtyByUnit } from "./match.js";
import { qtyText } from "./qty.js";
import { payoutOf } from "./fee.js";

const sec = x => x?.seconds || 0;
const day = s => { const d = new Date(s * 1000); return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate(); };
const what = o => `${o.color ? o.color + " " : ""}${o.fabricBn}, ${num(o.qty)} ${unitName(itemById(o.fabricId), o.unit || itemById(o.fabricId)?.unit)}`;

// role: "seller" or "buyer". notify: { want, match } from the profile (both on unless switched off)
export function buildInbox({ role, uid, orders = [], wants = [], listings = [], notify = {} }) {
  const out = [];
  const add = (id, t, icon, title, text, go) => { if (t) out.push({ id, t, icon, title, text, go }); };

  if (role === "seller") {
    orders.forEach(o => {
      add(o.id + ":0", sec(o.createdAt), "order", "নতুন অর্ডার এসেছে", `${o.buyerName || "ক্রেতা"}: ${what(o)}, ${money(o.total)}`, "orders");
      if (o.paid) add(o.id + ":paid", sec(o.paidAt), "money", "ক্রেতা টাকা দিয়েছেন", `${what(o)}, ${money(o.total)} টুকরো-তে জমা। এখন মাল পাঠান।`, "orders");
      if (o.status >= 3) add(o.id + ":3", sec(o.at3), "check", "ক্রেতা মাল হাতে পেয়েছেন", `${what(o)}। টাকা বুঝে পেলে “টাকা পেয়েছি” চাপুন।`, "orders");
      if (o.status >= 4) add(o.id + ":4", sec(o.at4), "money", "লেনদেন সম্পন্ন", `${what(o)}। আপনি পেলেন ${money(payoutOf(o))}।`, "orders");
    });
    if (notify.want !== false) {
      // buyers' wants, one note per item per day: "৩ জন ক্রেতা ডেনিম খুঁজছেন"
      const groups = {};
      wants.filter(w => w.open && w.buyerId !== uid).forEach(w => {
        const id = (w.fabricIds || [])[0]; if (!id) return;
        const k = day(sec(w.createdAt)) + ":" + id;
        (groups[k] = groups[k] || { id, list: [], t: 0 }).list.push(w);
        groups[k].t = Math.max(groups[k].t, sec(w.createdAt));
      });
      Object.entries(groups).forEach(([k, g]) => {
        const buyers = new Set(g.list.map(w => w.buyerId)).size, q = qtyText(qtyByUnit(g.list), g.id);
        add("want:" + k, g.t, "buyers", `${num(buyers)} জন ক্রেতা ${itemById(g.id)?.bn || "মাল"} খুঁজছেন`,
          (q ? "মোট " + q + "। " : "") + "আপনার কাছে থাকলে বাজারে তুলুন।", "sell:" + (itemById(g.id)?.cat || "fabric"));
      });
    }
  } else {
    orders.forEach(o => {
      const online = ["bkash", "nagad", "card"].includes(o.pay);
      add(o.id + ":0", sec(o.createdAt), "order", "অর্ডার পাঠানো হয়েছে",
        `${what(o)}। ` + (online && !o.paid && o.fee != null && o.status === 0 ? "টাকা দেওয়া বাকি: “আমার অর্ডার” থেকে পরিশোধ করুন।" : "বিক্রেতার উত্তরের অপেক্ষায়।"), "myorders");
      if (o.paid) add(o.id + ":paid", sec(o.paidAt), "money", "টাকা জমা হয়েছে", `${what(o)}, ${money(o.total)}। মাল হাতে পাওয়া পর্যন্ত টাকা টুকরো-তে থাকবে।`, "myorders");
      if (o.status >= 1) add(o.id + ":1", sec(o.at1), "check", "বিক্রেতা অর্ডার নিয়েছেন", `${what(o)}। শিগগির কুরিয়ারে পাঠাবেন।`, "myorders");
      if (o.status >= 2) add(o.id + ":2", sec(o.at2), "truck", "মাল কুরিয়ারে দেওয়া হয়েছে", `${what(o)}। হাতে পেলে “মাল পেয়েছি” চাপুন।`, "myorders");
      if (o.status >= 4) add(o.id + ":4", sec(o.at4), "money", "লেনদেন সম্পন্ন", `${what(o)}। ধন্যবাদ!`, "myorders");
      if (o.status < 0) add(o.id + ":off", sec(o.atOff) || sec(o.createdAt), "warn", "অর্ডার বাতিল হয়েছে", `${what(o)}। বিক্রেতার কাছে মাল নেই, অন্য দোকান থেকে দেখুন।`, "myorders");
    });
    if (notify.match !== false) {
      // new listings for each of my open wants, summed up per want
      wants.filter(w => w.open && w.buyerId === uid).forEach(w => {
        const since = sec(w.createdAt);
        const kinds = (w.kinds || []);
        const hits = listings.filter(l => (w.fabricIds || []).includes(l.fabricId) && l.sellerId !== uid && l.kgLeft > 0 && sec(l.createdAt) > since
          && (!kinds.length || !l.kind || kinds.some(k => k.endsWith(":" + l.kind))));
        if (!hits.length) return;
        const cheap = hits.reduce((a, b) => (b.price < a.price ? b : a));
        const it = itemById(w.fabricIds[0]);
        add("match:" + w.id + ":" + hits.length, Math.max(...hits.map(l => sec(l.createdAt))), "tag",
          `আপনার চাহিদার সাথে মেলে ${num(hits.length)}টা নতুন মাল`,
          `${fullName(it, kinds[0]?.split(":")[1]) || w.query}: সবচেয়ে কম ${money(cheap.price)}/${unitName(itemById(cheap.fabricId), cheap.unit)}, ${cheap.area || ""}`, "buy");
      });
    }
  }
  return out.sort((a, b) => b.t - a.t).slice(0, 60);
}
