import { itemById, unitOf, kgEquiv } from "../data/fabrics";
import { bn, money, num } from "../lib/bn";
import { Pic, CO2_PER_KG } from "../ui";
import { orderFee, payoutOf } from "../lib/fee";

// Live numbers from this seller's own listings and orders
export default function Dashboard({ listings, orders, all = [], trades = [], onOrders }) {
  // kilos only: a sack of chindi counts as 25 kg; gross, pieces, gaz and cones are not kilos
  const isKg = x => kgEquiv(x) > 0;
  const done = orders.filter(o => o.status >= 4);
  const open = orders.filter(o => o.status >= 0 && o.status < 4).length;
  const kgSold = done.reduce((n, o) => n + kgEquiv(o), 0);
  const income = done.reduce((n, o) => n + payoutOf(o), 0);   // what the seller keeps, after the 3% fee
  const fees = done.reduce((n, o) => n + orderFee(o), 0);
  // cash on delivery: the buyer paid the courier, so the fee is still owed to Tukro (settled at month end)
  const dues = done.filter(o => o.pay === "cod").reduce((n, o) => n + orderFee(o), 0);
  const buyers = new Set(done.map(o => o.buyerId)).size;
  const kgListed = listings.reduce((n, l) => n + kgEquiv({ ...l, qty: l.kg }), 0);
  const byFabric = {};
  done.filter(isKg).forEach(o => { byFabric[o.fabricId] = (byFabric[o.fabricId] || 0) + kgEquiv(o); });
  // Learning loop: every listing remembers what the AI said and what the seller finally chose
  const judged = all.filter(l => l.ai?.fabricId && l.ai?.finalId);
  const right = judged.filter(l => l.ai.fabricId === l.ai.finalId).length;
  return (
    <>
      <h1>আমার হিসাব</h1>
      {open > 0 && <button className="todo-card" onClick={onOrders}><Pic name="order" size={28} /><span><b>{bn(open)}টা অর্ডার চলছে</b><small>দেখতে ও এগিয়ে নিতে চাপুন</small></span><span className="cc-go" aria-hidden="true">›</span></button>}
      <div className="stat-row">
        <div className="stat"><b>{num(kgListed)}</b><span>কেজি তালিকাভুক্ত</span></div>
        <div className="stat"><b>{num(kgSold)}</b><span>কেজি বিক্রি</span></div>
        <div className="stat"><b>{money(income)}</b><span>আপনার আয় (ফি বাদে)</span></div>
        <div className="stat"><b>{bn(buyers)}</b><span>ক্রেতা</span></div>
      </div>
      {fees > 0 && <p className="fee-line">টুকরো ফি (৩%) মোট {money(fees)}{dues > 0 ? <> · ক্যাশ অন ডেলিভারির ফি বাকি <b>{money(dues)}</b>, মাস শেষে দেবেন</> : " · সব পরিশোধিত"}</p>}
      {kgSold > 0 && <>
        <h2>কোন মাল কত বিক্রি</h2>
        <div className="bars">{Object.entries(byFabric).sort((a, b) => b[1] - a[1]).map(([id, kg]) => (
          <div key={id}><div className="bar-label"><span>{itemById(id)?.bn}</span><span>{num(kg)} কেজি</span></div>
            <div className="bar"><i style={{ width: (kg / kgSold * 100) + "%", background: "var(--denim)" }} /></div></div>))}</div>
      </>}
      {done.length > 0 && <>
        <h2>ঝুট কোথায় গেল</h2>
        <ul className="trace">{done.map(o => <li key={o.id}><Pic name={itemById(o.fabricId)?.cat || "fabric"} size={28} /><div>{o.buyerName}<small>{num(o.qty)} {unitOf(o)} {o.fabricBn}</small></div></li>)}</ul>
      </>}
      {judged.length > 0 && <div className="learn">
        <b>{bn(Math.round(right / judged.length * 100))}%</b>
        <span>বার AI প্রথমবারেই মাল ঠিক চিনেছে ({bn(judged.length)}টা লিস্টিংয়ের মধ্যে)। বিক্রেতারা যেখানে ঠিক করে দিয়েছেন, সেগুলো পরের ট্রেনিংয়ে কাজে লাগবে।</span>
      </div>}
      <Together trades={trades} />
      {!listings.length && !orders.length && <div className="empty">প্রথম লিস্টিং দিলে এখানে হিসাব দেখা যাবে।</div>}
    </>
  );
}

// Everyone on Tukro together: kilos of jhut that went to new use this month and in all, from finished
// deals only (the same numbers as the tag on the home picture). This is the SDG 12.5 report.
const MONTHS = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
function Together({ trades }) {
  const kg = trades.filter(t => kgEquiv(t) > 0);
  if (!kg.length) return null;
  const start = new Date(); start.setDate(1); start.setHours(0, 0, 0, 0);
  const month = kg.filter(t => (t.createdAt?.seconds || 0) * 1000 >= start.getTime());
  const sum = list => list.reduce((n, t) => n + kgEquiv(t), 0);
  const byItem = {};
  month.forEach(t => { byItem[t.fabricId] = (byItem[t.fabricId] || 0) + kgEquiv(t); });
  const top = Object.entries(byItem).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const mKg = sum(month), allKg = sum(kg);
  return <>
    <h2>সবাই মিলে, টুকরো-তে</h2>
    <div className="together">
      <div className="stat-row">
        <div className="stat"><b>{num(mKg)}</b><span>কেজি ঝুট এই {MONTHS[start.getMonth()]} মাসে</span></div>
        <div className="stat"><b>{num(allKg)}</b><span>কেজি এ পর্যন্ত মোট</span></div>
        <div className="stat"><b>{bn(month.length)}</b><span>টা লেনদেন এই মাসে</span></div>
        <div className="stat"><b>{num(Math.round(mKg * CO2_PER_KG))}</b><span>কেজি কার্বন কম (প্রায়)</span></div>
      </div>
      {top.length > 0 && <div className="bars">{top.map(([id, q]) => (
        <div key={id}><div className="bar-label"><span>{itemById(id)?.bn}</span><span>{num(q)} কেজি</span></div>
          <div className="bar"><i style={{ width: (q / mKg * 100) + "%", background: "var(--ok)" }} /></div></div>))}</div>}
      <p className="note">শুধু শেষ হওয়া লেনদেন গোনা হয়। কার্বনের হিসাব: প্রতি কেজি ঝুট ফেলে না দিয়ে কাজে লাগালে প্রায় {bn(CO2_PER_KG)} কেজি কম।</p>
    </div>
  </>;
}
