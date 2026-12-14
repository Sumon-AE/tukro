import { items } from "../data/fabrics";
import { marketPrice } from "../lib/market";
import { bn } from "../lib/bn";

// "আজকের বাজারদর": the rate board every Mirpur jhut shop keeps in chalk, but computed by our price engine
// from the field survey plus live listings and finished deals. The arrow compares today's going rate with
// the field-survey middle, so traders see which way the market has moved.
export default function PriceBoard({ listings = [], trades = [], area = "", onPick, limit = 6 }) {
  const active = new Set([...listings, ...trades].map(x => x.fabricId));
  const rows = items.filter(i => i.kg && i.unit === "kg" && (active.has(i.id) || i.cat === "fabric"))
    .map(i => {
      const m = marketPrice(i.id, { listings, trades, area });
      const base = i.kg[0] + (i.kg[1] - i.kg[0]) * (i.cat === "fabric" ? 0.35 : 0.4);
      return { i, m, move: m ? Math.round((m.mid - base) / base * 100) : 0, live: active.has(i.id) };
    })
    .filter(r => r.m)
    .sort((a, b) => b.live - a.live || b.m.n - a.m.n)
    .slice(0, limit);
  return (
    <section className="board-rate" aria-label="আজকের বাজারদর">
      <header>
        <b>আজকের বাজারদর</b>
        <small>প্রতি কেজি, ফিল্ড রিসার্চ আর অ্যাপের লেনদেন থেকে</small>
      </header>
      <ul>
        {rows.map(({ i, m, move }) => (
          <li key={i.id}>
            <button onClick={() => onPick?.(i)}>
              <span className="br-name">{i.bn}</span>
              <span className="br-range">৳{bn(m.low)}–{bn(m.high)}</span>
              <span className={"br-move" + (move > 2 ? " up" : move < -2 ? " down" : "")}>
                {move > 2 ? "▲" : move < -2 ? "▼" : "–"}{Math.abs(move) > 2 ? bn(Math.abs(move)) + "%" : ""}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
