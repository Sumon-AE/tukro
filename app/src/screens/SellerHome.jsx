import { useLayoutEffect, useRef, useState } from "react";
import { itemById, unitOf, kgEquiv } from "../data/fabrics";
import { bn, num } from "../lib/bn";
import { Hero, icons, Pic, TagCard, CO2_PER_KG } from "../ui";
import { trustOf, TRUST_RULE } from "../lib/trust";
import { demandBoard } from "../lib/match";
import { qtyText } from "../lib/qty";
import { payoutOf } from "../lib/fee";
import PriceBoard from "./PriceBoard";


// The seller's first screen, built like the money and ride apps traders already use:
// earnings hidden behind a tap, one big camera button, a grid of picture buttons, then what needs attention.
export default function SellerHome({ profile, guest, mine, todo, onSell, onOrders, onDash, wants = [], uid, orders = [], trades = [], listings = [], ratings = [] }) {
  const me = trustOf(uid, ratings, trades);   // this seller's stars, sales and badge, as buyers see them
  const [show, setShow] = useState(false);
  const live = mine.filter(l => l.kgLeft > 0);
  const board = demandBoard(wants, uid).slice(0, 6);
  const done = orders.filter(o => o.status >= 4);
  const earned = done.reduce((s, o) => s + payoutOf(o), 0); // after the 3% Tukro fee
  const saved = done.reduce((s, o) => s + kgEquiv(o), 0);
  const jump = id => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const tiles = [
    { ic: <Pic name="fabric" />, t: "কাপড়", go: () => onSell("fabric"), c: "t-blue" },
    { ic: <Pic name="acc" />, t: "এক্সেসরিজ", go: () => onSell("acc"), c: "t-amber" },
    { ic: <Pic name="scrap" />, t: "চিন্দি", go: () => onSell("scrap"), c: "t-green" },
    { ic: <Pic name="tag" />, t: "আমার মাল", go: () => jump("mine"), c: "t-blue" },
    { ic: <Pic name="order" />, t: "অর্ডার", go: onOrders, c: "t-rose", n: todo },
    { ic: <Pic name="money" />, t: "হিসাব", go: onDash, c: "t-violet" },
    { ic: <Pic name="buyers" />, t: "চাহিদা", go: () => jump("demand"), c: "t-teal", n: board.length },
    { ic: <Pic name="scale" />, t: "বাজারদর", go: () => jump("rates"), c: "t-amber" }
  ];
  const hello = guest ? "টুকরো-তে স্বাগতম" : profile.shop || profile.name || "";
  return (
    <div className="home">
      <Hero trades={trades}>{t => <>
        <div className="hero-greet"><small>{t.hi}</small><FitName text={hello} /></div>
        {guest ? <div className="hero-pill quiet"><span className="reveal-coin"><Pic name="recycle" size={20} /></span><span>ঝুট ফেলবেন না, ছবি তুলে বিক্রি করুন</span></div>
          : <button className={"hero-pill reveal" + (show ? " on" : "")} onClick={() => setShow(s => !s)} aria-label="আয় দেখুন">
            <span className="reveal-coin">৳</span>
            <span>{show ? "মোট আয় ৳" + num(earned) : "আয় দেখতে ট্যাপ করুন"}</span>
          </button>}
      </>}</Hero>

      <button className="camera-card" onClick={() => onSell("fabric")}>
        <span className="cc-ic">{icons.camera}</span>
        <span className="cc-txt"><b>ছবি তুলে বিক্রি করুন</b><small>ছবি দিন, বাকিটা টুকরো করবে</small></span>
        <span className="cc-go" aria-hidden="true">{icons.back}</span>
      </button>

      <div className="tiles">
        {tiles.map(x => (
          <button key={x.t} className={"tile " + x.c} onClick={x.go}>
            <span className="tile-ic">{x.ic}{x.n > 0 && <i className="count">{bn(x.n)}</i>}</span>
            {x.t}
          </button>
        ))}
      </div>

      <div className="impact">
        <span className="impact-ic"><Pic name="leaf" size={22} /></span>
        {saved > 0
          ? <span><b>{num(saved)} কেজি</b> ঝুট আপনি ফেলে না দিয়ে বিক্রি করেছেন। প্রায় <b>{num(Math.round(saved * CO2_PER_KG))} কেজি</b> কার্বন দূষণ কম।</span>
          : <span>প্রতি কেজি ঝুট বিক্রি মানে প্রায় <b>৩ কেজি</b> কার্বন দূষণ কম। প্রথম বিক্রি থেকেই আপনার হিসাব এখানে দেখাবে।</span>}
      </div>

      {/* the seller's own standing, as buyers see it: one slim line, below the main buttons */}
      {!guest && (me.count > 0 || me.deals > 0) && <div className="my-trust">
        <span className="st-stars">{me.count > 0 ? <>★ {num(me.avg)} <small>({bn(me.count)} জন ক্রেতা)</small></> : <small>এখনো রেটিং নেই</small>}</span>
        <span className="mt-deals">{bn(me.deals)} বার মাল পৌঁছে দিয়েছেন</span>
        {me.trusted ? <span className="trusted">✓ বিশ্বস্ত বিক্রেতা</span> : <small className="mt-hint">বিশ্বস্ত ব্যাজ: ৩ বার পৌঁছানো আর গড় ৪ তারা হলে</small>}
      </div>}

      <div id="demand" />
      {board.length > 0 && <>
        <div className="sec"><h2>ক্রেতারা যা খুঁজছেন</h2></div>
        <div className="rail">{board.map(d => { const it = itemById(d.id); return it && (
          <button key={d.id} className="demand-card" onClick={() => onSell(it.cat)}>
            <b>{it.bn}</b>
            <span className="dc-line"><i>{bn(d.buyers)}</i> জন ক্রেতা</span>
            {d.qty > 0 && <span className="dc-line">{qtyText(d.qtyBy, d.id)} দরকার</span>}
            <span className="dc-cta">আমার আছে, বিক্রি করব</span>
          </button>); })}</div>
      </>}

      <div className="sec" id="mine"><h2>আমার মাল</h2><span className="sec-note">{bn(live.length)}টা বাজারে</span></div>
      {live.length ? <div className="grid">{live.map(l => <TagCard key={l.id} l={l} />)}</div>
        : <div className="empty">এখনো কিছু তোলেননি। উপরের ক্যামেরায় চাপ দিয়ে প্রথম মাল তুলুন।</div>}

      <div id="rates" className="rates-wrap"><PriceBoard listings={listings} trades={trades} area={profile.area} /></div>
    </div>
  );
}


// The shop name stays on one line over open sky: it steps down from 17px to 12px until it fits,
// and only a really long name ends with "…". Re-checked when the name or the screen width changes.
function FitName({ text }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const fit = () => { let size = 17; el.style.fontSize = size + "px"; while (el.scrollWidth > el.clientWidth + 1 && size > 12) { size -= 0.5; el.style.fontSize = size + "px"; } };
    fit(); document.fonts?.ready.then(fit);
    const ro = new ResizeObserver(fit); ro.observe(el.parentElement); return () => ro.disconnect();
  }, [text]);
  return <b ref={ref} title={text}>{text}</b>;
}
