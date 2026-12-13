import { ORDER_STEPS, advanceOrder } from "../lib/store";
import { bn, money } from "../lib/bn";
import { Swatch, useToast } from "../ui";

const PAY_BN = { bkash: "বিকাশ", nagad: "নগদ", cod: "ক্যাশ অন ডেলিভারি" };
// Who acts at each step: seller accepts (0->1) and ships (1->2), buyer confirms receipt (2->3), seller confirms money (3->4)
const actor = ["seller", "seller", "buyer", "seller"];
const actionBn = ["অর্ডার গ্রহণ করুন", "কুরিয়ারে পাঠিয়েছি", "কাপড় বুঝে পেয়েছি", "টাকা পেয়েছি"];

export default function Orders({ orders, view }) {
  const toast = useToast();
  if (!orders.length) return <div className="empty">{view === "buyer" ? "এখনো কোনো অর্ডার দেননি।" : "এখনো কোনো অর্ডার আসেনি।"}</div>;
  return orders.map(o => {
    const myTurn = o.status < 4 && actor[o.status] === view;
    return (
      <div className="ord" key={o.id}>
        <div className="ord-head">
          <Swatch fabricId={o.fabricId} thumb={o.thumb} />
          <div style={{ flex: 1 }}><b>{o.color} {o.fabricBn}, {bn(o.qty)} কেজি</b>
            <small>{view === "buyer" ? "বিক্রেতা: " + o.sellerName : "ক্রেতা: " + o.buyerName} · {PAY_BN[o.pay]} · {money(o.total)}</small></div>
        </div>
        <ul className="tl">{ORDER_STEPS.map((s, i) => <li key={i} className={i <= o.status ? "done" : i === o.status + 1 ? "next" : ""}>{s}</li>)}</ul>
        {o.status >= 4 ? <p className="paid">লেনদেন সম্পন্ন ✓</p> :
          myTurn ? <button className="big sm" onClick={async () => { try { await advanceOrder(o); } catch (e) { toast(e.message); } }}>{actionBn[o.status]}</button> :
          <p className="wait">{actor[o.status] === "seller" ? "বিক্রেতার উত্তরের অপেক্ষায়" : "ক্রেতার নিশ্চিত করার অপেক্ষায়"}</p>}
      </div>
    );
  });
}
