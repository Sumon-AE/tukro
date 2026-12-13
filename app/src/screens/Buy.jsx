import { useMemo, useState } from "react";
import { fabrics } from "../data/fabrics";
import { searchFabrics } from "../lib/ai";
import { placeOrder } from "../lib/store";
import { bn, money } from "../lib/bn";
import { Swatch, useToast } from "../ui";

const SIZE_BN = { than: "থান", large: "বড় টুকরো", small: "ছোট টুকরো" };
const PRODUCTS = ["বাচ্চাদের জামা", "পাঞ্জাবি", "শাড়ি", "টি-শার্ট", "ব্যাগ", "হুডি"];
const QUICK_FABRICS = ["cotton", "denim", "jersey", "check", "georgette", "fleece", "linen", "silk"];

export default function Buy({ listings, profile, uid }) {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [res, setRes] = useState(null);   // {fabricIds, mode, why_bn}
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(null);

  async function run(text) {
    setQ(text);
    if (!text.trim()) return setRes(null);
    setBusy(true); setRes(await searchFabrics(text)); setBusy(false);
  }
  const shown = useMemo(() => {
    const mine = listings;
    if (!res || !res.fabricIds.length) return mine;
    return mine.filter(l => res.fabricIds.includes(l.fabricId))
      .sort((a, b) => res.fabricIds.indexOf(a.fabricId) - res.fabricIds.indexOf(b.fabricId) || a.grade.localeCompare(b.grade));
  }, [listings, res, uid]);
  const names = res?.fabricIds.map(id => fabrics.find(f => f.id === id)?.bn).filter(Boolean);

  return (
    <>
      <h1>কী বানাতে চান?</h1>
      <p className="lead">লিখুন কী বানাবেন, অথবা সরাসরি কাপড়ের নাম। বাংলা, ইংরেজি বা Banglish, যেকোনোভাবে।</p>
      <form className="search" onSubmit={e => { e.preventDefault(); run(q); }}>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="যেমন: বাচ্চাদের জামা, baccader jama বা ডেনিম" aria-label="কী বানাতে চান" />
        <button type="submit" disabled={busy}>{busy ? "…" : "খুঁজুন"}</button>
      </form>
      <div className="chips"><span className="chip-label">যা বানাবেন</span>{PRODUCTS.map(p => <button key={p} className="chip" aria-pressed={q === p} onClick={() => run(p)}>{p}</button>)}</div>
      <div className="chips"><span className="chip-label">কাপড়ের নাম</span>{QUICK_FABRICS.map(id => { const f = fabrics.find(x => x.id === id); return <button key={id} className="chip" aria-pressed={q === f.bn} onClick={() => run(f.bn)}>{f.bn}</button>; })}</div>
      {res && (
        <div className="hint">
          {res.mode === "none" ? "এটা চিনতে পারিনি। অন্যভাবে লিখুন, আপাতত সব কাপড় দেখানো হচ্ছে।" :
            <>{res.why_bn ? res.why_bn + " " : ""}মানানসই কাপড়: {names.join(", ")}।</>}
        </div>
      )}
      <div className="list">
        {shown.length === 0 && <div className="empty">এই মুহূর্তে মানানসই কাপড় নেই। একটু পরে আবার দেখুন বা অন্য কিছু খুঁজুন।</div>}
        {shown.map(l => (
          <button key={l.id} className="card" onClick={() => setOpen(l)}>
            <Swatch fabricId={l.fabricId} thumb={l.thumb} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <h3>{l.color} {l.fabricBn}{l.sellerId === uid && <> <span className="badge">আপনার</span></>}</h3>
              <div className="sub">{SIZE_BN[l.size]}, মান {l.grade}</div>
              <div className="sub">{l.area}, {l.shop}</div>
              <div className="bottom"><span><b>{money(l.price)}</b>/কেজি</span><span className="badge">{bn(l.kgLeft)} কেজি আছে</span></div>
            </div>
          </button>
        ))}
      </div>
      {open && <OrderSheet l={open} onClose={() => setOpen(null)} onDone={() => { setOpen(null); toast("অর্ডার অনুরোধ গেছে। “আমার অর্ডার”-এ দেখুন।"); }} buyer={{ uid, ...profile }} />}
    </>
  );
}

function OrderSheet({ l, onClose, onDone, buyer }) {
  const toast = useToast();
  const f = fabrics.find(x => x.id === l.fabricId);
  const [qty, setQty] = useState(Math.min(10, l.kgLeft));
  const [pay, setPay] = useState("cod");
  const [busy, setBusy] = useState(false);
  const step = n => setQty(q => Math.max(5 > l.kgLeft ? 1 : 5, Math.min(l.kgLeft, q + n)));
  async function order() {
    setBusy(true);
    try { await placeOrder(l, buyer, qty, pay); onDone(); } catch (e) { toast(e.message); }
    setBusy(false);
  }
  return (
    <div className="sheet on" role="dialog" aria-modal="true" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet-body">
        <button className="close" onClick={onClose} aria-label="বন্ধ করুন">✕</button>
        <h2>{l.color} {l.fabricBn}</h2>
        <Swatch fabricId={l.fabricId} thumb={l.thumb} style={{ height: 150, marginBottom: 14 }} />
        <dl className="facts">
          <dt>টুকরো</dt><dd>{SIZE_BN[l.size]}, মান {l.grade}</dd>
          <dt>দাম</dt><dd>{money(l.price)} প্রতি কেজি</dd>
          <dt>বিক্রেতা</dt><dd>{l.shop}, {l.area}</dd>
        </dl>
        {f && <p className="uses">বানানো যায়: {f.uses.join(", ")}</p>}
        <h2 style={{ marginTop: 14 }}>কত কেজি?</h2>
        <div className="stepper"><button onClick={() => step(-5)} aria-label="কমান">−</button><output>{bn(qty)} কেজি</output><button onClick={() => step(5)} aria-label="বাড়ান">+</button></div>
        <h2>পেমেন্ট</h2>
        <div className="pay">
          {[["bkash", "বিকাশ"], ["nagad", "নগদ"], ["cod", "ক্যাশ অন ডেলিভারি"]].map(([k, v]) => <button key={k} className="chip" aria-pressed={pay === k} onClick={() => setPay(k)}>{v}</button>)}
        </div>
        <p className="note">{pay === "cod" ? "কাপড় হাতে পেয়ে কুরিয়ারকে নগদ টাকা দেবেন। কুরিয়ার সেই টাকা বিক্রেতার কাছে পৌঁছে দেবে।" : "টাকা টুকরো-তে জমা থাকবে। কাপড় বুঝে পাওয়ার পর তবেই বিক্রেতা পাবেন। (পরীক্ষামূলক, এখনো আসল টাকা কাটা হয় না)"}</p>
        <div className="total"><span>মোট (কুরিয়ার চার্জ আলাদা)</span><span>{money(qty * l.price)}</span></div>
        {l.sellerId === buyer.uid ? <p className="wait">এটা আপনার নিজের লিস্টিং। অন্য অ্যাকাউন্ট থেকে অর্ডার দিয়ে দেখুন।</p> :
          <button className="big sm" disabled={busy || qty < 1} onClick={order}>অর্ডার অনুরোধ পাঠান</button>}
      </div>
    </div>
  );
}
