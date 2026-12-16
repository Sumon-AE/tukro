import { useLayoutEffect, useRef, useState } from "react";
import { advanceOrder, declineOrder, friendly } from "../lib/store";
import { bn, money, num } from "../lib/bn";
import { Pic, useToast } from "../ui";
import { itemById, unitOf, kgEquiv } from "../data/fabrics";
import { orderFee, payoutOf } from "../lib/fee";
import { startPayment, openPayWindow, ONLINE, PAY_OFF } from "../lib/pay";

const PAY_BN = { bkash: "বিকাশ", nagad: "নগদ", card: "কার্ড", cod: "ক্যাশ অন ডেলিভারি" };
// Who acts at each step: seller accepts (0->1) and ships (1->2), buyer confirms receipt (2->3), seller confirms money (3->4)
const actor = ["seller", "seller", "buyer", "seller"];
const STEPS = ["অর্ডার", "গ্রহণ", "কুরিয়ার", "হাতে পেল", "টাকা"];
// What each side sees at each status: a short label, what to do, and the button
const SAY = {
  seller: [
    { chip: "নতুন অর্ডার", tone: "act", line: "মাল আছে? থাকলে গ্রহণ করুন।", btn: "অর্ডার গ্রহণ করুন" },
    { chip: "পাঠাতে হবে", tone: "act", line: "কুরিয়ারে দেওয়ার পর নিচের বোতাম চাপুন।", btn: "কুরিয়ারে পাঠিয়েছি" },
    { chip: "কুরিয়ারে আছে", tone: "wait", line: "ক্রেতা মাল বুঝে পেলে নিশ্চিত করবেন।" },
    { chip: "টাকা নিশ্চিত করুন", tone: "act", line: "টাকা হাতে এলে চাপুন। তাহলেই লেনদেন শেষ।", btn: "টাকা পেয়েছি" },
    { chip: "সম্পন্ন", tone: "ok", line: "লেনদেন শেষ। ঝুট আবার কাজে লাগল।" }
  ],
  buyer: [
    { chip: "অপেক্ষায়", tone: "wait", line: "বিক্রেতা এখনো দেখেননি। দেরি হলে কল করুন।" },
    { chip: "গ্রহণ হয়েছে", tone: "wait", line: "বিক্রেতা মাল প্যাক করছেন, শিগগির কুরিয়ারে দেবেন।" },
    { chip: "পথে আছে", tone: "act", line: "মাল হাতে পেয়ে মিলিয়ে দেখুন, তারপর চাপুন।", btn: "মাল বুঝে পেয়েছি" },
    { chip: "পেয়েছেন", tone: "wait", line: "বিক্রেতা টাকা পেলে লেনদেন শেষ হবে।" },
    { chip: "সম্পন্ন", tone: "ok", line: "লেনদেন শেষ। ধন্যবাদ।" }
  ]
};
const enDigits = s => (s || "").replace(/[০-৯]/g, d => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[^\d+]/g, "");
const waNumber = s => { const d = enDigits(s).replace(/^\+/, ""); return d.startsWith("880") ? d : d.startsWith("0") ? "88" + d : d; };

function Order({ o, view }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const off = o.status < 0;
  const online = ONLINE.includes(o.pay), paid = !!o.paid;
  let say = off ? { chip: "বাতিল", tone: "off", line: view === "seller" ? "আপনি অর্ডারটা নেননি। মাল আবার বাজারে আছে।" : "বিক্রেতা এই অর্ডার নিতে পারেননি। অন্য দোকান থেকে দেখুন।" + (paid ? " আপনার টাকা টুকরো ফেরত দেবে।" : "") } : SAY[view][o.status];
  // paid online, the money is already with Tukro: the seller's last step is to close the deal, not to collect cash
  if (!off && online && paid && view === "seller" && o.status === 3) say = { ...say, chip: "লেনদেন শেষ করুন", line: `টাকা টুকরো-তে জমা আছে। চাপলে টুকরো আপনাকে ${money(payoutOf(o))} পাঠাবে।`, btn: "লেনদেন শেষ করুন" };
  const myTurn = !off && o.status < 4 && actor[o.status] === view;
  const other = view === "buyer" ? o.sellerName : o.buyerName;
  const phone = view === "buyer" ? o.sellerPhone : o.buyerPhone;
  const it = itemById(o.fabricId);
  const going = useRef(false); // ignore a double tap while the first one is still working
  const act = async f => { if (going.current) return; going.current = true; setBusy(true); try { await f(o); } catch (e) { toast(friendly(e)); } going.current = false; setBusy(false); };
  return (
    <article className={"ord tone-" + say.tone} data-flip={o.id}>
      <div className="ord-head">
        <span className="ord-pic">{o.thumb ? <img src={o.thumb} alt="" /> : <Pic name={it?.cat || "fabric"} size={30} />}</span>
        <div className="ord-what">
          <b>{o.color} {o.fabricBn}, {num(o.qty)} {unitOf(o)}</b>
          <small>{view === "buyer" ? "বিক্রেতা" : "ক্রেতা"}: {other}{view === "seller" && o.buyerArea ? ", " + o.buyerArea : ""}</small>
        </div>
        <div className="ord-money"><b>{money(o.total)}</b>{o.off > 0 && <small className="ord-off">ছাড় {money(o.off * o.qty)}</small>}<small>{PAY_BN[o.pay]}</small>
          {online && !off && (paid || (o.fee != null && o.status < 4)) && <small className={paid ? "paid yes" : "paid no"}>{paid ? "✓ পরিশোধিত" : "টাকা বাকি"}</small>}</div>
      </div>
      {view === "seller" && !off && <p className="ord-fee">আপনি পাবেন <b>{money(payoutOf(o))}</b> · টুকরো ফি ৩% {money(orderFee(o))}{o.pay === "cod" ? " (মাস শেষে দেবেন)" : ""}</p>}
      <div className="ord-state">
        <span className="chip-state">{say.chip}</span>
        <span className="ord-line">{say.line}</span>
      </div>
      {off
        // a turned-down order stops at "গ্রহণ": that step shows a red ✕, so nobody waits for it
        ? <ol className="steps" aria-label="অর্ডার বাতিল হয়েছে">
          {STEPS.map((s, i) => <li key={s} className={i === 0 ? "done" : i === 1 ? "off" : "gone"}><i />{i === 1 ? "বাতিল" : s}</li>)}
        </ol>
        : <ol className="steps" aria-label={"ধাপ " + bn(o.status + 1) + " / ৫"}>
          {STEPS.map((s, i) => <li key={s} className={i <= o.status ? "done" : i === o.status + 1 ? "now" : ""}><i />{s}</li>)}
        </ol>}
      {online && !paid && !off && o.status === 0 && o.fee != null && (view === "buyer"
        ? PAY_OFF[o.pay] ? <p className="ord-fee">{PAY_OFF[o.pay]}</p> : <button className="big sm pay-now" disabled={busy} onClick={() => act(x => startPayment(x.id, openPayWindow()))}>{PAY_BN[o.pay]} দিয়ে {money(o.total)} পরিশোধ করুন</button>
        : <p className="ord-fee">ক্রেতা এখনো টাকা দেননি। টাকা জমা হলে এখানে “পরিশোধিত” লেখা আসবে।</p>)}
      {myTurn && <button className="big sm" disabled={busy} onClick={() => act(advanceOrder)}>{say.btn}</button>}
      {myTurn && view === "seller" && o.status === 0 && <button className="linkish ord-no" disabled={busy} onClick={() => act(declineOrder)}>মাল নেই, অর্ডার নেব না</button>}
      {phone && !off && o.status < 4 && <div className="ord-contact">
        <a className="contact" href={"tel:" + enDigits(phone)}><Pic name="phone" size={20} />কল করুন</a>
        <a className="contact wa" href={"https://wa.me/" + waNumber(phone)} target="_blank" rel="noreferrer"><Pic name="chat" size={20} />WhatsApp</a>
      </div>}
    </article>
  );
}

export default function Orders({ orders, view }) {
  const [showDone, setShowDone] = useState(false);
  // the whole history stays here: every finished deal, with the money and kilos added up
  const done = orders.filter(o => o.status >= 4);
  const doneKg = done.reduce((n, o) => n + kgEquiv(o), 0);
  if (!orders.length) return <div className="empty">{view === "buyer" ? "এখনো কোনো অর্ডার দেননি। “বাজার” থেকে পছন্দের মাল বেছে অর্ডার দিন।" : "এখনো কোনো অর্ডার আসেনি। মাল বাজারে তুললে ক্রেতারা এখানে অর্ডার দেবেন।"}</div>;
  const t = o => o.createdAt?.seconds || 0;
  const mine = o => o.status >= 0 && o.status < 4 && actor[o.status] === view;
  const todo = orders.filter(mine).sort((a, b) => t(b) - t(a));
  // A buyer must not miss a turned-down order: for two days it stays up top in red, then it moves to "শেষ হয়েছে"
  const now = Date.now() / 1000;
  const fresh = o => view === "buyer" && o.status < 0 && now - ((o.atOff || o.createdAt)?.seconds || 0) < 2 * 86400;
  const off = orders.filter(fresh).sort((a, b) => t(b) - t(a));
  const going = orders.filter(o => o.status >= 0 && o.status < 4 && !mine(o)).sort((a, b) => t(b) - t(a));
  const closed = orders.filter(o => (o.status >= 4 || o.status < 0) && !fresh(o)).sort((a, b) => t(b) - t(a));
  // One list with the section titles in it, every card keyed by its order: when an order moves to another section
  // (the seller taps "কুরিয়ারে পাঠিয়েছি"), the same card glides to its new place instead of vanishing and reappearing.
  const rows = [];
  const part = (key, title, list) => {
    if (!list.length) return;
    rows.push(<div key={"h-" + key} className="sec" data-flip={"h-" + key}><h2>{title}</h2><span className="sec-note">{bn(list.length)}টা</span></div>);
    list.forEach(o => rows.push(<Order key={o.id} o={o} view={view} />));
  };
  part("off", "বাতিল হয়েছে", off);
  part("todo", "আপনার কাজ বাকি", todo);
  part("going", "চলছে", going);
  if (closed.length) {
    rows.push(<button key="h-closed" data-flip="h-closed" className="sec sec-btn" onClick={() => setShowDone(s => !s)} aria-expanded={showDone}><h2>আগের অর্ডার</h2><span className="sec-note">{bn(closed.length)}টা {showDone ? "▲" : "▼"}</span></button>);
    if (done.length) rows.push(<p key="h-sum" data-flip="h-sum" className="ord-history">এ পর্যন্ত {bn(done.length)}টা লেনদেন সম্পন্ন · মোট {money(done.reduce((n, o) => n + (Number(o.total) || 0), 0))}{doneKg > 0 ? ` · ${num(doneKg)} কেজি ঝুট ${view === "buyer" ? "কাজে লাগালেন" : "বিক্রি করলেন"}` : ""}</p>);
    if (showDone) closed.forEach(o => rows.push(<Order key={o.id} o={o} view={view} />));
  }
  return <FlipList>{rows}</FlipList>;
}

// Moves its children smoothly when their order changes (the "FLIP" trick: note where each one was, let React put it
// in its new place, then slide it from the old place to the new). Nothing moves on the first draw.
function FlipList({ children }) {
  const box = useRef(null), last = useRef(null);
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const now = new Map();
    for (const c of el.children) if (c.dataset.flip) now.set(c.dataset.flip, c.offsetTop);
    const before = last.current; last.current = now;
    if (!before || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const c of el.children) {
      const id = c.dataset.flip; if (!id) continue;
      if (!before.has(id)) { c.animate?.([{ opacity: 0, transform: "scale(.97)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.22,1,.36,1)" }); continue; }
      const dy = before.get(id) - now.get(id);
      if (dy) c.animate?.([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 340, easing: "cubic-bezier(.22,1,.36,1)" });
    }
  });
  return <div className="ord-list" ref={box}>{children}</div>;
}
