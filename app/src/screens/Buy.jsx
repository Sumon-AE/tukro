import { useMemo, useRef, useState } from "react";
import { fabrics, itemById, CATS, unitOf, unitsOf, unitName, kindsInText, fullName } from "../data/fabrics";
import { searchFabrics, classifyPhoto } from "../lib/ai";
import { shrink } from "../lib/image";
import { placeOrder, addWant, closeWant, friendly } from "../lib/store";
import { marketPrice, isDeal } from "../lib/market";
import { rankListings, matchesForWant } from "../lib/match";
import { bn, money, num, digitsOnly } from "../lib/bn";
import { useBack } from "../lib/back";
import { startPayment, openPayWindow, closePayWindow, showResult, ONLINE, PAY_OFF } from "../lib/pay";
import { stepOf, minOrder, bulkOf, unitPrice } from "../lib/qty";
import { trustMap, TRUST_RULE } from "../lib/trust";
import { Hero, Swatch, TagCard, icons, Pic, useToast } from "../ui";
import PriceBoard from "./PriceBoard";

const SIZE_BN = { than: "থান", large: "বড় টুকরো", small: "ছোট টুকরো" };
const PRODUCTS = [["বাচ্চাদের জামা", "frock"], ["শার্ট-পাঞ্জাবি", "shirt"], ["শাড়ি", "sari"], ["টি-শার্ট", "tshirt"],
  ["ব্যাগ", "bag"], ["জ্যাকেট-হুডি", "hoodie"], ["বোতাম, চেইন", "acc"], ["বালিশের ভরাট", "bed"]];
const catOf = l => l.cat || itemById(l.fabricId)?.cat || "fabric";

export default function Buy({ listings, profile, uid, trades = [], ratings = [], wants = [], needAccount = () => true, view = "home", onMarket }) {
  const toast = useToast();
  const trust = useMemo(() => trustMap(ratings, trades), [ratings, trades]);   // each seller's stars and sales
  const [q, setQ] = useState("");
  const [res, setRes] = useState(null);   // {fabricIds, mode, why_bn}
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(null);
  const [cat, setCat] = useState("all");
  const [wantQty, setWantQty] = useState("50");
  const [wantUnit, setWantUnit] = useState("");
  const [sort, setSort] = useState("new");                   // the market page: newest, best price, or nearest first
  // a want can be in the item's own units: buttons by the gross, chindi by the sack...
  useBack(!!open, () => setOpen(null));                      // back closes the item sheet
  useBack(!!res, () => { setQ(""); setRes(null); });         // then clears the search

  // Search by photo: the buyer shows a piece of fabric or a button (or a picture of it), the same AI that reads a
  // seller's photo says what it is, and the market shows that item, its close matches next.
  const photoRef = useRef(null), camRef = useRef(null);
  const [camMenu, setCamMenu] = useState(false);              // "take a photo" or "from the gallery"
  useBack(camMenu, () => setCamMenu(false));
  async function byPhoto(e) {
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    setBusy("photo"); setRes(null);
    try {
      const [small, thumb] = await Promise.all([shrink(file, 640), shrink(file, 160, 0.7)]);
      setQ(""); 
      // the first answer is enough for a search: don't wait for the second opinion of the in-phone model
      const r = await new Promise(done => {
        let sent = false; const once = x => { if (!sent) { sent = true; done(x); } };
        classifyPhoto(small, once).then(once, () => once(null));
      });
      const f = r && itemById(r.fabricId);
      if (!f) { setRes({ fabricIds: [], mode: "none", photo: thumb, q: "" }); return; }
      const ids = [f.id, ...(r.choices || []).filter(id => id !== f.id && itemById(id))].slice(0, 3);
      setQ(f.bn);
      setRes({ fabricIds: ids, mode: "photo", photo: thumb, q: f.bn,
        why_bn: `ছবিতে AI দেখছে ${f.bn}${r.color ? ` (${r.color})` : ""}${r.how === "check" ? ", তবে পুরো নিশ্চিত না" : ""}।` });
    } catch { setRes({ fabricIds: [], mode: "none", q: "" }); }
    finally { setBusy(false); }
  }

  async function run(text) {
    setQ(text);
    if (!text.trim()) return setRes(null);
    setBusy(true);
    try { const r = await searchFabrics(text); setRes({ ...r, q: text, fabricIds: Array.isArray(r?.fabricIds) ? r.fabricIds : [] }); }
    catch { setRes({ fabricIds: [], mode: "none" }); }
    setBusy(false);
  }
  // Our matching engine ranks what fits: item, area, price against the going rate, grade, enough stock
  const ranked = useMemo(() => {
    let pool = cat === "all" ? listings : listings.filter(l => catOf(l) === cat);
    const ids = res?.fabricIds || [];
    if (ids.length) pool = pool.filter(l => ids.includes(l.fabricId));
    if (!ids.length) return pool.map(l => ({ l, why: [], deal: isDeal(l, marketPrice(l.fabricId, { listings, trades, size: l.size, grade: l.grade, area: l.area, excludeId: l.id, unit: l.unit, kind: l.kind })) }));
    const r = rankListings(pool, { fabricIds: ids, area: profile.area, qty: Number(wantQty) || 10, listings, trades, kinds: kindsInText(res?.q) });
    // the buyer's own stock is never a "best match" for them: keep it at the end
    return [...r.filter(x => x.l.sellerId !== uid), ...r.filter(x => x.l.sellerId === uid).map(x => ({ ...x, best: false, why: [] }))];
  }, [listings, trades, res, cat, profile.area, wantQty, uid]);
  const names = res?.fabricIds.map(id => itemById(id)?.bn).filter(Boolean);
  const myCity = (profile.area || "").replace(/[\s\-–,।০-৯0-9]+$/g, "").replace(/\s/g, "");
  const featured = [...listings].filter(l => l.thumb && l.sellerId !== uid).sort((a, b) => b.kgLeft * b.price - a.kgLeft * a.price).slice(0, 5);
  const near = myCity ? listings.filter(l => (l.area || "").replace(/\s/g, "").startsWith(myCity) && l.sellerId !== uid).slice(0, 8) : [];
  const myWants = wants.filter(w => w.buyerId === uid && w.open).map(w => ({ w, found: matchesForWant(w, listings) }));
  const canWant = res && res.fabricIds.length > 0 && ranked.length < 3 && !myWants.some(x => x.w.query === q);
  const wItem = itemById(res?.fabricIds?.[0]), wUnits = unitsOf(wItem);
  const wUnit = wUnits.includes(wantUnit) ? wantUnit : wUnits[0];

  async function saveWant() {
    if (!needAccount("চাহিদা রাখতে লগইন করুন। মাল এলে আপনাকে জানাব।")) return;
    try {
      await addWant({ buyerId: uid, buyerName: profile.shop || profile.name, query: q, fabricIds: res.fabricIds.slice(0, 4), kinds: kindsInText(q), qty: Number(wantQty) || 0, unit: wUnit, area: profile.area || "" });
      toast("চাহিদা রাখা হলো। মানানসই মাল এলেই এখানে দেখাবে, আর বিক্রেতারাও জানবেন।");
    } catch (e) { toast("রাখা যায়নি। " + friendly(e)); }
  }

  const sheet = open && <OrderSheet l={open} trust={trust[open.sellerId]} onClose={() => setOpen(null)} onDone={quiet => { setOpen(null); if (!quiet) toast("অর্ডার অনুরোধ গেছে। “আমার অর্ডার”-এ দেখুন।"); }} buyer={{ uid, ...profile }} needAccount={needAccount} />;

  if (view === "market") {
    // The market: every lot on sale, by kind, sorted the way the buyer wants
    const price = l => { const m = marketPrice(l.fabricId, { listings, trades, size: l.size, grade: l.grade, area: l.area, excludeId: l.id, unit: l.unit, kind: l.kind }); return m ? l.price / m.mid : 9; };
    const near = l => myCity && (l.area || "").replace(/\s/g, "").startsWith(myCity) ? 0 : 1;
    const t = l => l.createdAt?.seconds || 0;
    const list = [...ranked].sort(sort === "cheap" ? (a, b) => price(a.l) - price(b.l)
      : sort === "near" ? (a, b) => near(a.l) - near(b.l) || t(b.l) - t(a.l) : (a, b) => t(b.l) - t(a.l));
    return (
      <section className="market">
        <div className="market-head"><h1>বাজার</h1><span className="sec-note">{bn(list.length)}টা মাল বিক্রি হচ্ছে</span></div>
        <div className="tabs" role="group" aria-label="কী ধরনের মাল">
          {[{ id: "all", bn: "সব" }, ...CATS].map(c => <button key={c.id} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.bn}</button>)}
        </div>
        <div className="pay sort-chips" role="group" aria-label="সাজান">
          {[["new", "নতুন আগে"], ["cheap", "ভালো দাম আগে"], ["near", "আমার এলাকা আগে"]].map(([k, v]) =>
            <button key={k} className="chip" aria-pressed={sort === k} onClick={() => setSort(k)}>{v}</button>)}
        </div>
        {list.length === 0 ? <div className="empty">এই ধরনের মাল এখন বাজারে নেই। হোম থেকে খুঁজে চাহিদা রেখে যান, মাল এলে জানাব।</div> :
          <div className="grid">{list.map(({ l, deal }) => <TagCard key={l.id} l={l} mine={l.sellerId === uid} deal={deal} trust={trust[l.sellerId]} onClick={() => setOpen(l)} />)}</div>}
        {sheet}
      </section>
    );
  }

  return (
    <>
      <Hero kind="buyer" trades={trades}>{t => <>
        <div className="hero-greet"><small>{t.hi}</small><b>কী খুঁজছেন?</b></div>
        <form className="searchbar hero-pill" onSubmit={e => { e.preventDefault(); run(q); }}>
          {icons.buy}
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="কাপড়, এক্সেসরিজ বা কী বানাবেন" aria-label="কী বানাতে চান" />
          <button type="button" className="search-cam" disabled={!!busy} onClick={() => setCamMenu(m => !m)} aria-label="ছবি দিয়ে খুঁজুন" aria-expanded={camMenu} title="ছবি দিয়ে খুঁজুন">{icons.camera}</button>
          <button type="submit" disabled={!!busy}>{busy ? "…" : "খুঁজুন"}</button>
          <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={byPhoto} />
          <input ref={photoRef} type="file" accept="image/*" hidden onChange={byPhoto} />
          {camMenu && <>
            <button type="button" className="cam-scrim" aria-label="বন্ধ করুন" onClick={() => setCamMenu(false)} />
            <div className="cam-menu" role="menu">
              <b>ছবি দিয়ে খুঁজুন</b>
              <button type="button" role="menuitem" onClick={() => { setCamMenu(false); camRef.current?.click(); }}>{icons.camera}<span>ক্যামেরায় ছবি তুলুন</span></button>
              <button type="button" role="menuitem" onClick={() => { setCamMenu(false); photoRef.current?.click(); }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/></svg><span>গ্যালারি থেকে ছবি নিন</span></button>
              <small>কাপড় বা বোতামের কাছ থেকে, আলোতে তোলা ছবি সবচেয়ে ভালো চেনে।</small>
            </div>
          </>}
        </form>
      </>}</Hero>

      {myWants.length > 0 && (
        <div className="wants">
          {myWants.map(({ w, found }) => (
            <div key={w.id} className={"want" + (found.length ? " hit" : "")}>
              <div>
                <b>{wantName(w)}{w.qty ? `, ${num(w.qty)} ${unitName(itemById(w.fabricIds?.[0]), w.unit || "kg")}` : ""}</b>
                <small>{found.length ? `${bn(found.length)}টা নতুন মাল মিলেছে` : "মানানসই মাল এলে এখানে জানাব"}</small>
              </div>
              {found.length > 0 && <button className="chip on" onClick={() => run(w.query)}>দেখুন</button>}
              <button className="iconbtn sm" aria-label="চাহিদা মুছুন" onClick={() => closeWant(w.id)}>✕</button>
            </div>
          ))}
        </div>
      )}

      {busy && <div className="hint searching">{busy === "photo" ? "AI ছবি দেখে মাল চিনছে…" : "AI মানানসই মাল খুঁজছে…"}</div>}
      {res && !busy && (
        <div className="hint result-head">
          {res.photo && <img className="result-photo" src={res.photo} alt="আপনার দেওয়া ছবি" />}
          <div>
            <b>{res.photo ? (res.q ? `ছবি থেকে: ${res.q}` : "আপনার ছবি") : `“${q}”`}</b>
            <span>{res.mode === "none" ? (res.photo ? "ছবিটা চিনতে পারিনি। কাছ থেকে, আলোতে আরেকটা ছবি দিন, বা লিখে খুঁজুন।" : "এটা চিনতে পারিনি। অন্যভাবে লিখুন, আপাতত সব মাল দেখানো হচ্ছে।") :
              <>{res.why_bn ? res.why_bn + " " : ""}মানানসই: {names.join(", ")}। {bn(ranked.filter(x => x.l.sellerId !== uid).length)}টা মাল পাওয়া গেছে।</>}</span>
          </div>
          <button className="iconbtn sm" aria-label="খোঁজা মুছুন" onClick={() => { setQ(""); setRes(null); }}>✕</button>
        </div>
      )}

      {!res && !busy && <>
        <div className="sec"><h2>কী বানাবেন?</h2><span className="sec-note">AI মানানসই মাল খুঁজে দেবে</span></div>
        <div className="products">
          {PRODUCTS.map(([p, ic]) => <button key={p} className="prod" onClick={() => run(p)}><span className="prod-ic"><Pic name={ic} size={34} /></span>{p}</button>)}
        </div>
      </>}

      {!res && featured.length > 0 && (
        <div className="feature-rail">{featured.map(l => (
          <button key={l.id} className="feature" onClick={() => setOpen(l)}>
            {l.thumb ? <img src={l.thumb} alt="" /> : <span className="feature-fill" />}
            <span className="feature-txt">
              <small>{l.area}</small>
              <b>{l.fabricBn}, {num(l.kgLeft)} {unitOf(l)}</b>
              <span className="feature-price">{money(l.price)}<small>/{unitOf(l)}</small></span>
            </span>
          </button>))}
        </div>
      )}


      {canWant && (
        <div className="wantbox">
          <b>মনমতো মাল কম? চাহিদা রেখে যান</b>
          <small>বিক্রেতারা দেখবেন কী খুঁজছেন। মানানসই মাল এলেই আপনাকে দেখাব।</small>
          {wUnits.length > 1 && <div className="pay want-units">{wUnits.map(u => <button key={u} type="button" className="chip" aria-pressed={wUnit === u} onClick={() => setWantUnit(u)}>{unitName(wItem, u)}</button>)}</div>}
          <div className="row">
            <label className="qty">কত {unitName(wItem, wUnit)}<input inputMode="numeric" value={wantQty} onChange={e => setWantQty(digitsOnly(e.target.value))} /></label>
            <button className="big sm" onClick={saveWant}>চাহিদা রাখুন</button>
          </div>
        </div>
      )}

      {!res && <PriceBoard listings={listings} trades={trades} area={profile.area} onPick={i => run(i.bn)} />}

      {!res && cat === "all" && near.length > 0 && <>
        <div className="sec"><h2>আপনার এলাকায় নতুন</h2><span className="sec-note">{profile.area}</span></div>
        <div className="rail">{near.map(l => <TagCard key={l.id} l={l} mine={l.sellerId === uid} trust={trust[l.sellerId]} onClick={() => setOpen(l)} />)}</div>
      </>}

      {!res && <button className="todo-card to-market" onClick={onMarket}><Pic name="shop" size={28} /><span><b>বাজারের সব মাল দেখুন</b><small>{bn(listings.length)}টা মাল বিক্রি হচ্ছে, ধরন আর দাম দিয়ে সাজানো যায়</small></span><span className="cc-go" aria-hidden="true">›</span></button>}
      {res && <div className="tabs" role="group" aria-label="কী ধরনের মাল">
        {[{ id: "all", bn: "সব" }, ...CATS].map(c => <button key={c.id} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.bn}</button>)}
      </div>}
      {!res ? null : ranked.length === 0 ? <div className="empty">এই মুহূর্তে মানানসই মাল নেই। উপরে চাহিদা রেখে যান, বা অন্য কিছু খুঁজুন।</div> :
        <div className="grid">{ranked.map(({ l, why, best, deal }) => (
          <div key={l.id} className={"slot" + (best ? " best" : "")}>
            {best && <span className="best-tag">সেরা মিল</span>}
            <TagCard l={l} mine={l.sellerId === uid} deal={deal} trust={trust[l.sellerId]} note={why.join(" · ")} onClick={() => setOpen(l)} />
          </div>))}</div>}
      {sheet}
    </>
  );
}

function OrderSheet({ l, trust, onClose, onDone, buyer, needAccount = () => true }) {
  const toast = useToast();
  const f = itemById(l.fabricId);
  // one tap adds a sensible amount for how it is sold: 5 kg, 1 gross, 50 pieces, 1 sack... and that is also the
  // smallest order (or all that is left). The seller may give a bulk discount from some amount up.
  const by = stepOf(l), least = minOrder(l), bulk = bulkOf(l), u = unitOf(l);
  const [qty, setQty] = useState(Math.min(by * 2, l.kgLeft));
  const [limit, setLimit] = useState("");      // said right under the stepper when a tap goes past the limits
  const [pay, setPay] = useState("cod");
  const [busy, setBusy] = useState(false);
  const going = useRef(false); // a second tap before React re-renders must not place a second order
  const step = n => {
    const next = qty + n * by;
    if (next < least) { setLimit(least < by ? `শুধু ${num(l.kgLeft)} ${u} বাকি আছে, এটুকুই নেওয়া যাবে।` : `সর্বনিম্ন ${num(least)} ${u} অর্ডার করতে হয়, এর কম অর্ডার করা যায় না।`); setQty(least); return; }
    if (next > l.kgLeft) { setLimit(`বিক্রেতার কাছে ${num(l.kgLeft)} ${u}-ই আছে, এর বেশি অর্ডার করা যাবে না।`); setQty(l.kgLeft); return; }
    setLimit(""); setQty(next);
  };
  const price = unitPrice(l, qty), saved = (l.price - price) * qty, total = qty * price;
  async function order() {
    if (going.current) return;
    if (!needAccount("অর্ডার দিতে লগইন করুন। বিক্রেতা জানবেন কে কিনছেন।")) return;
    going.current = true; setBusy(true);
    // bKash, Nagad or card: the payment window must open inside this tap, before anything is awaited
    const pw = ONLINE.includes(pay) ? openPayWindow() : null;
    try {
      const id = await placeOrder(l, buyer, qty, pay);
      // pay now; if the buyer comes back without paying, the order waits in "আমার অর্ডার"
      if (ONLINE.includes(pay)) {
        try {
          const how = await startPayment(id, pw);
          if (how === "popup") showResult("opened", id);  // this window waits on "আমার অর্ডার" for the result
          return;
        } catch (e) { toast("অর্ডার জমা হয়েছে, কিন্তু টাকা দেওয়ার পেজ খোলেনি। \"আমার অর্ডার\" থেকে আবার পরিশোধ করুন।"); onDone(true); }
      }
      else onDone();
    } catch (e) { closePayWindow(pw, "অর্ডার জমা হয়নি। অ্যাপে ফিরে আবার চেষ্টা করুন।"); toast(friendly(e)); }
    going.current = false; setBusy(false);
  }
  return (
    <div className="sheet on" role="dialog" aria-modal="true" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet-body">
        <button className="close" onClick={onClose} aria-label="বন্ধ করুন">✕</button>
        <Swatch fabricId={l.fabricId} thumb={l.thumb} style={{ height: 200, marginBottom: 14 }} />
        <h2>{l.color} {l.fabricBn}</h2>
        <p className="bigprice">{money(l.price)}<small> প্রতি {unitOf(l)}</small> <span className="badge">{num(l.kgLeft)} {unitOf(l)} আছে</span></p>
        <dl className="facts">
          {catOf(l) === "fabric" && <><dt>টুকরো</dt><dd>{SIZE_BN[l.size]}, মান {l.grade}</dd></>}
          <dt>বিক্রেতা</dt><dd>{l.shop}, {l.area}</dd>
        </dl>
        {/* how far to trust this seller: buyers' stars, sales that reached a buyer, and the badge (app records only) */}
        <div className="seller-trust">
          {trust?.count ? <span className="st-stars">★ {num(trust.avg)} <small>· {bn(trust.count)} জন ক্রেতার রেটিং</small></span>
            : <span className="st-none">{trust?.deals ? "এখনো রেটিং নেই" : "নতুন বিক্রেতা, এখনো রেটিং নেই"}</span>}
          {trust?.deals > 0 && <span className="st-deals">{bn(trust.deals)} বার মাল পৌঁছে দিয়েছেন</span>}
          {trust?.trusted && <span className="trusted">✓ বিশ্বস্ত বিক্রেতা</span>}
        </div>
        {trust?.trusted && <p className="note st-why">“বিশ্বস্ত বিক্রেতা” মানে টুকরো-তে {TRUST_RULE}।</p>}
        {f && <p className="uses">বানানো যায়: {f.uses.join(", ")}</p>}
        <h2 style={{ marginTop: 14 }}>কত {unitOf(l)}?</h2>
        <div className="stepper"><button onClick={() => step(-1)} aria-label="কমান">−</button><output>{num(qty)} {u}</output><button onClick={() => step(1)} aria-label="বাড়ান">+</button></div>
        {limit && <p className="qty-limit" role="alert" key={limit + qty}>{limit}</p>}
        <ul className="qty-rules">
          <li>সর্বনিম্ন অর্ডার {num(least)} {u}{least < by ? " (এটুকুই বাকি)" : ""}</li>
          {bulk && <li className={qty >= bulk.min ? "got" : ""}>{qty >= bulk.min
            ? `✓ ছাড় পাচ্ছেন: ${num(bulk.min)} ${u} বা বেশি নিলে প্রতি ${u} ৳${bn(bulk.off)} কম`
            : `${num(bulk.min)} ${u} বা বেশি নিলে প্রতি ${u} ৳${bn(bulk.off)} কম${bulk.min <= l.kgLeft ? ` (আর ${num(bulk.min - qty)} ${u} বাড়ালেই)` : ""}`}</li>}
        </ul>
        <h2>পেমেন্ট</h2>
        <div className="pay">
          {[["bkash", "বিকাশ"], ["nagad", "নগদ"], ["card", "কার্ড"], ["cod", "ক্যাশ অন ডেলিভারি"]].map(([k, v]) => <button key={k} className={"chip" + (PAY_OFF[k] ? " chip-off" : "")} aria-pressed={pay === k} onClick={() => setPay(k)}>{v}{PAY_OFF[k] && <small> শিগগির</small>}</button>)}
        </div>
        {PAY_OFF[pay] ? <p className="note pay-off">{PAY_OFF[pay]}</p> : <p className="note">{pay === "cod" ? "কাপড় হাতে পেয়ে কুরিয়ারকে নগদ টাকা দেবেন। কুরিয়ার সেই টাকা বিক্রেতার কাছে পৌঁছে দেবে।" : ({ bkash: "বিকাশের নিরাপদ পেজে টাকা দেবেন।", nagad: "নিরাপদ পেমেন্ট পেজে নগদ দিয়ে টাকা দেবেন।", card: "নিরাপদ পেমেন্ট পেজে ভিসা বা মাস্টারকার্ড দিয়ে টাকা দেবেন।" }[pay] || "নিরাপদ পেমেন্ট পেজে টাকা দেবেন।") + " টাকা টুকরো-তে জমা থাকবে, কাপড় বুঝে পাওয়ার পর তবেই বিক্রেতা পাবেন। (পরীক্ষামূলক: আসল টাকা কাটা হয় না)"}</p>}
        {saved > 0 && <div className="total saved"><span>ছাড় ({num(qty)} {u} × ৳{bn(l.price - price)})</span><span>−{money(saved)}</span></div>}
        <div className="total"><span>মোট (কুরিয়ার চার্জ আলাদা)</span><span>{saved > 0 && <s>{money(qty * l.price)}</s>}{money(total)}</span></div>
        {l.sellerId === buyer.uid ? <p className="wait">এটা আপনার নিজের লিস্টিং। অন্য অ্যাকাউন্ট থেকে অর্ডার দিয়ে দেখুন।</p> :
          <button className="big sm" disabled={busy || qty < 1 || PAY_OFF[pay]} onClick={order}>{ONLINE.includes(pay) ? `অর্ডার দিন ও ${money(total)} পরিশোধ করুন` : "অর্ডার অনুরোধ পাঠান"}</button>}
      </div>
    </div>
  );
}

// A want is shown by the items it stands for ("ডেনিম"), not by what the buyer happened to type ("denim")
const wantName = w => { const kindOf = it => (w.kinds || []).find(k => k.startsWith(it.kinds + ":"))?.split(":")[1]; const names = (w.fabricIds || []).map(itemById).filter(Boolean).map(it => fullName(it, kindOf(it))); return names.length ? names.slice(0, 2).join(", ") + (names.length > 2 ? " …" : "") : w.query; };
