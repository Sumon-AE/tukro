import { bn } from "../lib/bn";
import { Pic } from "../ui";

// "৫ মিনিট আগে", "গতকাল": how long ago, the way people say it
function ago(t) {
  const s = Date.now() / 1000 - t;
  if (s < 60) return "এইমাত্র";
  if (s < 3600) return bn(Math.floor(s / 60)) + " মিনিট আগে";
  if (s < 86400) return bn(Math.floor(s / 3600)) + " ঘণ্টা আগে";
  if (s < 2 * 86400) return "গতকাল";
  return bn(Math.floor(s / 86400)) + " দিন আগে";
}

// The inbox page: everything new for this side, newest first. Tapping a note goes where it points.
// The switches let a person turn off the summaries they do not want (order news always comes).
export default function Inbox({ items, seenAt = 0, role, notify = {}, onGo, onNotify }) {
  const key = role === "seller" ? "want" : "match";
  const on = notify[key] !== false;
  return (
    <section className="inbox">
      <h1>নোটিফিকেশন</h1>
      <label className="inbox-switch">
        <span><b>{role === "seller" ? "ক্রেতাদের চাহিদার খবর" : "চাহিদার সাথে মেলা মালের খবর"}</b>
          <small>{role === "seller" ? "কোন মাল কতজন খুঁজছেন, দিনে একবার একসাথে" : "আপনার চাহিদার মতো নতুন মাল এলে"}</small></span>
        <input type="checkbox" role="switch" checked={on} onChange={e => onNotify({ ...notify, [key]: e.target.checked })} />
      </label>
      {items.length === 0
        ? <div className="empty">এখনো কোনো খবর নেই। {role === "seller" ? "অর্ডার বা ক্রেতাদের চাহিদা এলে এখানে দেখাবে।" : "অর্ডারের খবর আর মানানসই নতুন মাল এলে এখানে দেখাবে।"}</div>
        : <ul className="inbox-list">{items.map(n => (
          <li key={n.id}><button className={n.t > seenAt ? "new" : ""} onClick={() => onGo(n.go)}>
            <Pic name={n.icon} size={30} />
            <span><b>{n.title}</b><small>{n.text}</small><i>{ago(n.t)}</i></span>
          </button></li>))}</ul>}
    </section>
  );
}
