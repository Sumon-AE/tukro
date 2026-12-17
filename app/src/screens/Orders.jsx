import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { advanceOrder, declineOrder, rateOrder, updateShipping, friendly } from "../lib/store";
import { COURIERS, courierOf, courierName, readTracking, hostOf } from "../lib/courier";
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

// 1 to 5 stars; tapping one sets the rating (read-only when onRate is missing)
function Stars({ value = 0, onRate, busy }) {
  return <span className={"stars" + (onRate ? " can" : "")} role={onRate ? "radiogroup" : "img"} aria-label={value ? `${bn(value)} তারা` : "রেটিং দিন"}>
    {[1, 2, 3, 4, 5].map(n => onRate
      ? <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${bn(n)} তারা`} disabled={busy} className={n <= value ? "on" : ""} onClick={() => onRate(n)}>★</button>
      : <i key={n} className={n <= value ? "on" : ""}>★</i>)}
  </span>;
}

// Opens and closes smoothly: the height grows from nothing (so the cards below slide down instead of jumping),
// and it stays in place while closing until the slide is over.
function Reveal({ open, children }) {
  const [shown, setShown] = useState(open), [on, setOn] = useState(open);
  useEffect(() => {
    if (open) { setShown(true); const r = requestAnimationFrame(() => requestAnimationFrame(() => setOn(true))); return () => cancelAnimationFrame(r); }
    setOn(false); const t = setTimeout(() => setShown(false), 320); return () => clearTimeout(t);
  }, [open]);
  if (!shown) return null;
  return <div className={"slide-open" + (on ? " on" : "")}><div>{children}</div></div>;
}

// Which courier, and its tracking link (from the courier's SMS) or number. Used when shipping, and later to correct it.
function ShipForm({ init = {}, busy, label, onSubmit, onCancel }) {
  const [c, setC] = useState(init.courier || ""), [name, setName] = useState(init.courierName || "");
  const [t, setT] = useState(init.trackUrl || init.trackNo || "");
  const tr = readTracking(t);
  const ready = c && (c !== "other" || name.trim());
  return <div className="ship-form">
    <b>কোন কুরিয়ারে পাঠালেন?</b>
    <div className="chips">{COURIERS.map(x => <button key={x.id} type="button" className="chip" aria-pressed={c === x.id} onClick={() => setC(x.id)}>{x.bn}</button>)}</div>
    <Reveal open={c === "other"}><label>কুরিয়ারের নাম<input value={name} maxLength={30} placeholder="যেমন: করতোয়া কুরিয়ার" onChange={e => setName(e.target.value)} /></label></Reveal>
    <label>ট্র্যাকিং নম্বর, বা কুরিয়ারের SMS-এর লিংক<input value={t} maxLength={400} inputMode="url" autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="নম্বর লিখুন, বা SMS-এর লিংক পেস্ট করুন" onChange={e => setT(e.target.value)} /></label>
    <p className={"note" + (tr.trackUrl ? " ok" : "")}>{tr.trackUrl ? `✓ লিংক পাওয়া গেছে (${hostOf(tr.trackUrl)})। ক্রেতা এক চাপেই দেখবেন মাল কোথায়।`
      : tr.trackNo ? "ক্রেতা নম্বরটা কপি করে কুরিয়ারের সাইটে দেখবেন। SMS-এ লিংক এলে সেটা দিন, আরও সহজ।"
      : "কুরিয়ার SMS-এ যে লিংক বা নম্বর দেয়, সেটা দিন। এখন না থাকলে পরে দিতে পারবেন।"}</p>
    <button className="big sm" disabled={busy || !ready} onClick={() => onSubmit({ courier: c, courierName: name, ...tr })}>{!c ? "আগে কুরিয়ার বেছে নিন" : !ready ? "কুরিয়ারের নাম লিখুন" : label}</button>
    <button type="button" className="linkish ord-no" disabled={busy} onClick={onCancel}>বাতিল</button>
  </div>;
}

// The buyer's stars: pick, see what it means, then confirm; changeable later
const RATE_WORD = ["", "খুব খারাপ", "ভালো না", "মোটামুটি", "ভালো", "খুব ভালো"];
function RateBox({ rating, busy, onSave }) {
  const [edit, setEdit] = useState(!rating), [pick, setPick] = useState(rating?.stars || 0);
  useEffect(() => { if (rating) setEdit(false); }, [rating?.stars]);
  if (!edit) return <div className="ord-rate">
    <span>আপনার রেটিং</span><Stars value={rating.stars} />
    <button type="button" className="linkish" onClick={() => { setPick(rating.stars); setEdit(true); }}>বদলান</button>
  </div>;
  return <div className="ord-rate open">
    <span>{pick ? `${bn(pick)} তারা: ${RATE_WORD[pick]}` : "বিক্রেতা কেমন ছিলেন? তারা বেছে নিন"}</span>
    <Stars value={pick} onRate={setPick} busy={busy} />
    <div className="rate-do">
      <button className="big sm" disabled={!pick || busy} onClick={() => onSave(pick)}>{pick ? "রেটিং জমা দিন" : "আগে তারা বেছে নিন"}</button>
      {rating && <button type="button" className="linkish" onClick={() => setEdit(false)}>বাতিল</button>}
    </div>
  </div>;
}

function Order({ o, view, rating }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [ship, setShip] = useState(false);     // the seller's courier form: shipping now, or correcting it later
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
  // copy the tracking number; if the phone refuses, an old-style copy, and if that fails too, say the number
  const copy = (t, msg = "নম্বর কপি হয়েছে") => {
    const old = () => { try { const a = document.createElement("textarea"); a.value = t; a.setAttribute("readonly", ""); a.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(a); a.select(); const ok = document.execCommand("copy"); a.remove(); return ok; } catch { return false; } };
    const done = ok => toast(ok ? msg : `নম্বর: ${t} (কপি হয়নি, নিজে লিখে নিন)`);
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t).then(() => done(true), () => done(old()));
    else done(old());
  };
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
      {/* on the way: which courier, and a one-tap way to follow the parcel. Gone once the goods are in hand. */}
      {!off && o.status === 2 && o.courier && <Reveal open={!ship}><div className="ord-courier">
        <Pic name="truck" size={22} />
        <div>
          <b>{courierName(o)}{o.trackNo ? ` · নম্বর ${o.trackNo}` : ""}</b>
          {o.trackUrl ? <small>ট্র্যাকিং লিংক: {hostOf(o.trackUrl)}</small>
            : !o.trackNo ? <small>{view === "buyer" ? "বিক্রেতা এখনো ট্র্যাকিং নম্বর দেননি। দরকার হলে কল করুন।" : "ট্র্যাকিং নম্বর বা লিংক দিলে ক্রেতা নিজেই মাল কোথায় দেখতে পারবেন।"}</small>
            : view === "buyer" && courierOf(o.courier)?.note ? <small>{courierOf(o.courier).note}</small> : null}
        </div>
        <span className="ord-courier-do">
          {o.trackNo && !o.trackUrl && <button type="button" className="chip" onClick={() => copy(o.trackNo)}>কপি</button>}
          {o.trackUrl ? <a className="chip on" href={o.trackUrl} target="_blank" rel="noopener noreferrer">ট্র্যাক করুন</a>
            : o.trackNo && courierOf(o.courier)?.url ? <a className="chip on" href={courierOf(o.courier).url} target="_blank" rel="noopener noreferrer" onClick={() => copy(o.trackNo, "নম্বর কপি হয়েছে। কুরিয়ারের সাইটে নম্বরের ঘরে Paste করুন।")}>ট্র্যাক করুন</a> : null}
          {view === "seller" && <button type="button" className="chip" onClick={() => setShip(true)}>{o.trackNo || o.trackUrl ? "বদলান" : "নম্বর দিন"}</button>}
        </span>
      </div></Reveal>}
      {view === "seller" && !off && o.status === 2 && <Reveal open={ship}>
        <ShipForm init={o} busy={busy} label="ঠিক আছে, জমা দিন" onCancel={() => setShip(false)}
          onSubmit={f => act(async x => { await updateShipping(x, f); setShip(false); toast("কুরিয়ারের তথ্য জমা হয়েছে"); })} />
      </Reveal>}
      {/* shipping: the button opens the courier form in its place */}
      {myTurn && view === "seller" && o.status === 1 ? <>
        <Reveal open={!ship}><button className="big sm" disabled={busy} onClick={() => setShip(true)}>{say.btn}</button></Reveal>
        <Reveal open={ship}><ShipForm busy={busy} label="পাঠানো নিশ্চিত করুন" onCancel={() => setShip(false)} onSubmit={f => act(async x => { await advanceOrder(x, f); setShip(false); })} /></Reveal>
      </> : myTurn && <button className="big sm" disabled={busy} onClick={() => act(advanceOrder)}>{say.btn}</button>}
      {/* once the goods are in hand: the buyer rates the seller (and can change it); the seller sees the stars */}
      {!off && o.status >= 3 && (view === "buyer"
        ? <RateBox rating={rating} busy={busy} onSave={n => act(x => rateOrder(x, n).then(() => toast(`ধন্যবাদ! ${bn(n)} তারা দিয়েছেন।`)))} />
        : rating ? <div className="ord-rate"><span>ক্রেতার রেটিং</span><Stars value={rating.stars} /></div> : null)}
      {myTurn && view === "seller" && o.status === 0 && <button className="linkish ord-no" disabled={busy} onClick={() => act(declineOrder)}>মাল নেই, অর্ডার নেব না</button>}
      {phone && !off && o.status < 4 && <div className="ord-contact">
        <a className="contact" href={"tel:" + enDigits(phone)}><Pic name="phone" size={20} />কল করুন</a>
        <a className="contact wa" href={"https://wa.me/" + waNumber(phone)} target="_blank" rel="noreferrer"><Pic name="chat" size={20} />WhatsApp</a>
      </div>}
    </article>
  );
}

export default function Orders({ orders, view, ratings = [] }) {
  const rateOf = id => ratings.find(r => r.id === id);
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
    list.forEach(o => rows.push(<Order key={o.id} o={o} view={view} rating={rateOf(o.id)} />));
  };
  part("off", "বাতিল হয়েছে", off);
  part("todo", "আপনার কাজ বাকি", todo);
  part("going", "চলছে", going);
  if (closed.length) {
    rows.push(<button key="h-closed" data-flip="h-closed" className="sec sec-btn" onClick={() => setShowDone(s => !s)} aria-expanded={showDone}><h2>আগের অর্ডার</h2><span className="sec-note">{bn(closed.length)}টা {showDone ? "▲" : "▼"}</span></button>);
    if (done.length) rows.push(<p key="h-sum" data-flip="h-sum" className="ord-history">এ পর্যন্ত {bn(done.length)}টা লেনদেন সম্পন্ন · মোট {money(done.reduce((n, o) => n + (Number(o.total) || 0), 0))}{doneKg > 0 ? ` · ${num(doneKg)} কেজি ঝুট ${view === "buyer" ? "কাজে লাগালেন" : "বিক্রি করলেন"}` : ""}</p>);
    if (showDone) closed.forEach(o => rows.push(<Order key={o.id} o={o} view={view} rating={rateOf(o.id)} />));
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
