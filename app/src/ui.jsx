import { bn, money, num } from "./lib/bn";
import { unitOf, kgEquiv } from "./data/fabrics";
import { EMOJI } from "./emoji";
import { bulkOf } from "./lib/qty";

// A colour picture icon (Fluent Emoji). Drawn as an image so the icons' inner ids never clash.
const emojiUrl = {};
export function Pic({ name, size = 32 }) {
  const svg = EMOJI[name]; if (!svg) return null;
  emojiUrl[name] = emojiUrl[name] || "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  return <img className="pic" src={emojiUrl[name]} width={size} height={size} alt="" draggable="false" />;
}
import { createContext, useContext, useState, useCallback, useRef, useEffect } from "react";

const swClass = { cotton: "sw-white", cambric: "sw-white", voile: "sw-white", denim: "sw-denim", check: "sw-check", jersey: "sw-black",
  pique: "sw-black", acc_button: "sw-mixed", scrap_white: "sw-white", scrap: "sw-mixed", fleece: "sw-maroon", rayon: "sw-floral", georgette: "sw-floral", twill: "sw-yellow", gabardine: "sw-yellow", khadi: "sw-yellow" };
export function Swatch({ fabricId, thumb, style }) {
  return <div className={"swatch " + (thumb ? "" : swClass[fabricId] || "sw-mixed")} style={style}>{thumb && <img src={thumb} alt="" />}</div>;
}

const ToastCtx = createContext(() => {});
export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(""); const t = useRef();
  const toast = useCallback(m => { setMsg(m); clearTimeout(t.current); t.current = setTimeout(() => setMsg(""), 3200); }, []);
  return <ToastCtx.Provider value={toast}>{children}<div className={"toast" + (msg ? " on" : "")} role="status" aria-live="polite">{msg}</div></ToastCtx.Provider>;
}
export const useToast = () => useContext(ToastCtx);

// Opens and closes smoothly: the height grows from nothing (so whatever is below slides down instead of jumping),
// and it stays in place while closing until the slide is over (then onClosed).
export function SlideOpen({ open, children, onClosed }) {
  const [shown, setShown] = useState(open), [on, setOn] = useState(open);
  useEffect(() => {
    if (open) { setShown(true); const r = requestAnimationFrame(() => requestAnimationFrame(() => setOn(true))); return () => cancelAnimationFrame(r); }
    setOn(false); const t = setTimeout(() => { setShown(false); onClosed?.(); }, 320); return () => clearTimeout(t);
  }, [open]);
  if (!shown) return null;
  return <div className={"slide-open" + (on ? " on" : "")}><div>{children}</div></div>;
}

// A listing shown the way jhut is sold: the fabric photo with a kraft price tag tied to it
export function TagCard({ l, mine, deal, note, trust, onClick }) {
  return (
    <button className="tagcard" onClick={onClick}>
      <Swatch fabricId={l.fabricId} thumb={l.thumb} />
      <span className="tag" aria-hidden="false">
        <span className="tag-price">{money(l.price)}<small>/{unitOf(l)}</small></span>
      </span>
      <span className="tc-body">
        {deal && <span className="deal">কম দাম</span>}
        <b>{l.fabricBn}{mine && <span className="badge mine">আপনার</span>}</b>
        {(trust?.trusted || trust?.count > 0) && <span className="tc-trust">{trust.trusted && <i>✓ বিশ্বস্ত</i>}{trust.count > 0 && <>★ {num(trust.avg)}</>}</span>}
        <span>{num(l.kgLeft)} {unitOf(l)} আছে</span>
        {bulkOf(l) && <span className="tc-bulk">{num(l.bulkMin)}+ {unitOf(l)} নিলে ছাড়</span>}
        <span className="tc-area">{icons.pin}{l.area}</span>
        {note && <small className="tc-note">{note}</small>}
      </span>
    </button>
  );
}

const S = p => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p} />;
// Picture icons: a soft filled shape plus a line drawing, so each one reads as a real object at a glance
const D = ({ children }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
const F = { fill: "currentColor", fillOpacity: 0.16 };
export const pics = {
  // fabric roll with a length of cloth hanging from it
  roll: <D><path {...F} d="M7.5 13.5H20.5l-1.6 3 1.6 3H7.5z"/><circle {...F} cx="7.5" cy="9" r="4.5"/><circle cx="7.5" cy="9" r="1.7"/><path d="M7.5 4.5h7a4.5 4.5 0 0 1 4.3 3.2"/><path d="M12 16.5h4"/></D>,
  // sewing button with four holes
  button: <D><circle {...F} cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5.5"/><circle cx="10.2" cy="10.2" r=".9" fill="currentColor"/><circle cx="13.8" cy="10.2" r=".9" fill="currentColor"/><circle cx="10.2" cy="13.8" r=".9" fill="currentColor"/><circle cx="13.8" cy="13.8" r=".9" fill="currentColor"/></D>,
  // thread spool
  spool: <D><rect {...F} x="7" y="6" width="10" height="12" rx="1"/><path d="M5 4h14M5 20h14"/><path d="M7 9l10-2M7 12l10-2M7 15l10-2M7 18l10-2"/><path d="M17 16c2 0 3 1.5 3 3.5"/></D>,
  // scissors with small cut pieces
  scraps: <D><circle {...F} cx="6" cy="17" r="2.6"/><circle {...F} cx="12" cy="17" r="2.6"/><path d="M7.6 15L15 4M10.4 15L6 8"/><path {...F} d="M15.5 13.5l3-1 1.5 3-3 1.2zM16 19l2.6-.6.6 2.6-2.6.4z"/></D>,
  // parcel
  parcel: <D><path {...F} d="M4 8l8-4 8 4v8.5l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8.5"/><path d="M8 6l8 4"/></D>,
  // money bag with taka
  money: <D><path {...F} d="M8.5 7h7c3 2.5 5 5.5 5 8.5 0 3-2.5 4.5-8.5 4.5S3.5 18.5 3.5 15.5C3.5 12.5 5.5 9.5 8.5 7z"/><path d="M8.5 7L7 3.5h10L15.5 7"/><text x="12" y="17.6" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="currentColor" stroke="none" fontFamily="Hind Siliguri, sans-serif">৳</text></D>,
  // two buyers asking
  buyers: <D><circle {...F} cx="9" cy="8" r="3.2"/><path {...F} d="M3 19.5c.6-3.5 3-5.5 6-5.5s5.4 2 6 5.5z"/><circle cx="17" cy="7" r="2.4"/><path d="M15.5 13.2c2.8 0 4.8 2 5.5 5"/></D>,
  // baby frock
  frock: <D><path {...F} d="M9 4h6l1 4-1.5 1.5L19 20H5l4.5-10.5L8 8z"/><path d="M9 4c.5 1.5 1.5 2 3 2s2.5-.5 3-2M9.5 9.5h5M7 17h10"/></D>,
  // panjabi with front placket
  panjabi: <D><path {...F} d="M9 3h6l4.5 3-1.5 4.5-2-1V21H8V9.5l-2 1L4.5 6z"/><path d="M12 3v8M10.8 6h.01M10.8 8.5h.01M8 18h8"/></D>,
  // folded saree with a patterned border
  saree: <D><path d="M12 6.2V5a1.5 1.5 0 1 1 1.5-1.5"/><path d="M12 6.2L3.5 10.5h17z"/><path {...F} d="M5 10.5v9h14v-9"/><path d="M5 16.5h14M5 18h14"/><path d="M8.5 13.2h.01M12 13.2h.01M15.5 13.2h.01"/></D>,
  // t-shirt
  tshirt: <D><path {...F} d="M8.5 4L4 6.5l1.8 4L8 9.5V20h8V9.5l2.2 1 1.8-4L15.5 4c-.5 1.5-1.8 2.3-3.5 2.3S9 5.5 8.5 4z"/></D>,
  // shopping bag
  bag: <D><path {...F} d="M5 8h14l-1.2 12.5H6.2z"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/></D>,
  // hoodie
  hoodie: <D><path {...F} d="M8 6a4 4 0 0 1 8 0l4 3-1.8 4-2.2-1.2V21H8v-9.2L5.8 13 4 9z"/><path d="M9.5 6.5c.6 1.5 1.5 2.3 2.5 2.3s1.9-.8 2.5-2.3M10.5 9v3M13.5 9v3M9.5 16.5h5"/></D>,
  // pillow, for scraps used as filling
  pillow: <D><path {...F} d="M5 6c4 1.6 10 1.6 14 0 1.6 4 1.6 8 0 12-4-1.6-10-1.6-14 0-1.6-4-1.6-8 0-12z"/><path d="M5 6l-1.2-1.4M19 6l1.2-1.4M5 18l-1.2 1.4M19 18l1.2 1.4"/><path d="M9 10.5h.01M12 12h.01M15 10.5h.01M10.5 14h.01M13.5 14h.01"/></D>,
};
export const icons = {
  check: <S><path d="M5 12.5l4.5 4.5L19 7"/></S>,
  leaf: <S><path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15"/><path d="M5 19l7-7"/></S>,
  home: <S><path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/></S>,
  orders: <S><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></S>,
  pin: <S><path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/></S>,
  back: <S><path d="M15 5l-7 7 7 7"/></S>,
  roll: <S><ellipse cx="7" cy="12" rx="3" ry="7"/><path d="M7 5h11v14H7"/><path d="M18 19l3 2"/></S>,
  button: <S><circle cx="12" cy="12" r="8"/><circle cx="10" cy="10" r="1"/><circle cx="14" cy="10" r="1"/><circle cx="10" cy="14" r="1"/><circle cx="14" cy="14" r="1"/></S>,
  scrap: <S><path d="M4 15l4-7 3 4 2-3 4 6"/><path d="M3 19h18"/><path d="M14 6l3-2 2 3"/></S>,
  shirt: <S><path d="M8 3l4 2 4-2 5 4-3 3-2-1v12H8V9L6 10 3 7z"/></S>,
  kurta: <S><path d="M9 3h6l1 3 3 2-2 3-2-1v11H9V10l-2 1-2-3 3-2z"/><path d="M12 3v6"/></S>,
  saree: <S><path d="M6 21c0-8 2-15 6-18 4 3 6 10 6 18"/><path d="M9 9c3 1 5 4 6 12"/></S>,
  bag: <S><path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></S>,
  baby: <S><circle cx="12" cy="6" r="3"/><path d="M7 21l1-9h8l1 9M8 14l-3-2M16 14l3-2"/></S>,
  hoodie: <S><path d="M8 4a4 4 0 0 1 8 0l4 4-2 3-2-1v11H8V10l-2 1-2-3z"/><path d="M10 13h4"/></S>,
  sell: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>,
  dash: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 20V10M12 20V4M19 20v-7"/></svg>,
  buy: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/></svg>,
  myorders: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 7h14l-1.5 12h-11z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>,
  camera: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>,
  mic: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>
};

// The painted banner at the top of the home screens: Tukro's story (factory, van of jhut, the shop),
// in morning, evening or night colours depending on the time, with the greeting to match.
// Greeting and picture by the clock. Night starts at 7:30 PM, when it is already dark in Bangladesh.
export function timeOfDay(at = new Date()) {
  const m = typeof at === "number" ? at * 60 : at.getHours() * 60 + at.getMinutes();
  if (m >= 5 * 60 && m < 12 * 60) return { hi: "শুভ সকাল", art: "day" };
  if (m < 16 * 60 && m >= 12 * 60) return { hi: "শুভ দুপুর", art: "day" };
  if (m >= 16 * 60 && m < 18 * 60) return { hi: "শুভ বিকেল", art: "dusk" };
  if (m >= 18 * 60 && m < 19 * 60 + 30) return { hi: "শুভ সন্ধ্যা", art: "dusk" };
  return { hi: "শুভ রাত্রি", art: "night" };
}
// The picture says the story; a small tag in the empty sky says the result: how much jhut was sold
// on Tukro today instead of being dumped (live, from finished deals; all-time if nothing sold yet today).
// kilos of jhut sold through Tukro (finished deals only): today, and in all
// kg CO2-eq kept out of the air per kg of textile waste that is reused or recycled instead of dumped.
// Source: mechanical recycling vs landfill, 5,368 vs 8,310 kg CO2-eq per tonne of apparel waste
// (Comparative energy demand and carbon footprint of textile waste management, Australia, 2025, PMC11953081).
// Reusing whole pieces saves more, so this is on the safe side.
export const CO2_PER_KG = 2.9;
export function jhutSaved(trades = []) {
  const kgOf = list => list.reduce((n, x) => n + kgEquiv(x), 0); // kg, and sacks of chindi as 25 kg
  const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
  return { today: kgOf(trades.filter(x => (x.createdAt?.seconds || 0) * 1000 >= midnight.getTime())), total: kgOf(trades) };
}
export function Hero({ children, kind = "seller", trades = [] }) {
  const t = timeOfDay();
  const { today, total } = jhutSaved(trades);
  const fmt = n => num(Math.round(n));
  return <section className={"hero hero-" + kind + " hero-" + t.art} style={{ backgroundImage: `url(/art/scene-${t.art}.webp)` }}>
    <div className="hero-top">
      {children(t)}
      <p className="hero-sdg" title="জাতিসংঘের টেকসই উন্নয়ন লক্ষ্য ১২.৫: বর্জ্য কমানো ও আবার ব্যবহার">
        <Pic name="recycle" size={13} />
        {/* everyone together, not this person: their own figure is on the profile page */}
        {today > 0 ? <span>আজ <b>{fmt(today)} কেজি</b> ঝুট পুনর্ব্যবহার হয়েছে</span>
          : total > 0 ? <span>এ পর্যন্ত <b>{fmt(total)} কেজি</b> ঝুট পুনর্ব্যবহার হয়েছে</span>
          : <span>ঝুট ফেলবেন না</span>}
        <i className="sdg-tag">SDG ১২.৫</i>
      </p>
    </div>
  </section>;
}
