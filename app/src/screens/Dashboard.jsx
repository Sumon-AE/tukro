import { itemById, unitOf } from "../data/fabrics";
import { bn, money, num } from "../lib/bn";
import { Pic } from "../ui";

// Live numbers from this seller's own listings and orders
export default function Dashboard({ listings, orders, all = [], onOrders }) {
  const isKg = x => unitOf(x) === "কেজি";  // lace is sold by the gaz; keep it out of kg totals
  const done = orders.filter(o => o.status >= 4);
  const open = orders.filter(o => o.status >= 0 && o.status < 4).length;
  const kgSold = done.filter(isKg).reduce((n, o) => n + o.qty, 0);
  const income = done.reduce((n, o) => n + o.total, 0);
  const buyers = new Set(done.map(o => o.buyerId)).size;
  const kgListed = listings.filter(isKg).reduce((n, l) => n + l.kg, 0);
  const byFabric = {};
  done.filter(isKg).forEach(o => { byFabric[o.fabricId] = (byFabric[o.fabricId] || 0) + o.qty; });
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
        <div className="stat"><b>{money(income)}</b><span>মোট আয়</span></div>
        <div className="stat"><b>{bn(buyers)}</b><span>ক্রেতা</span></div>
      </div>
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
      {!listings.length && !orders.length && <div className="empty">প্রথম লিস্টিং দিলে এখানে হিসাব দেখা যাবে।</div>}
    </>
  );
}
