import { fabrics } from "../data/fabrics";
import { bn, money } from "../lib/bn";
import Orders from "./Orders";

// Live numbers from this seller's own listings and orders
export default function Dashboard({ listings, orders }) {
  const done = orders.filter(o => o.status >= 4);
  const kgSold = done.reduce((n, o) => n + o.qty, 0);
  const income = done.reduce((n, o) => n + o.total, 0);
  const buyers = new Set(done.map(o => o.buyerId)).size;
  const kgListed = listings.reduce((n, l) => n + l.kg, 0);
  const byFabric = {};
  done.forEach(o => { byFabric[o.fabricId] = (byFabric[o.fabricId] || 0) + o.qty; });
  return (
    <>
      <h1>আমার হিসাব</h1>
      {orders.some(o => o.status < 4) && <><h2>অর্ডার</h2><Orders orders={orders.filter(o => o.status < 4)} view="seller" /></>}
      <div className="stat-row">
        <div className="stat"><b>{bn(kgListed)}</b><span>কেজি তালিকাভুক্ত</span></div>
        <div className="stat"><b>{bn(kgSold)}</b><span>কেজি বিক্রি</span></div>
        <div className="stat"><b>{money(income)}</b><span>মোট আয়</span></div>
        <div className="stat"><b>{bn(buyers)}</b><span>ক্রেতা</span></div>
      </div>
      {kgSold > 0 && <>
        <h2>কোন কাপড় কত বিক্রি</h2>
        <div className="bars">{Object.entries(byFabric).sort((a, b) => b[1] - a[1]).map(([id, kg]) => (
          <div key={id}><div className="bar-label"><span>{fabrics.find(f => f.id === id)?.bn}</span><span>{bn(kg)} কেজি</span></div>
            <div className="bar"><i style={{ width: (kg / kgSold * 100) + "%", background: "var(--denim)" }} /></div></div>))}</div>
      </>}
      {done.length > 0 && <>
        <h2>ঝুট কোথায় গেল</h2>
        <ul className="trace">{done.map(o => <li key={o.id}><div className={"swatch sw-mixed"} /><div>{o.buyerName}<small>{bn(o.qty)} কেজি {o.fabricBn}</small></div></li>)}</ul>
      </>}
      {!listings.length && !orders.length && <div className="empty">প্রথম লিস্টিং দিলে এখানে হিসাব দেখা যাবে।</div>}
    </>
  );
}
