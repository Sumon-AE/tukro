// Find an item from what a trader types, even with spelling mistakes:
// "জর্জট" -> জর্জেট, "jorjet" -> জর্জেট, "denm" -> ডেনিম, "বুতাম" -> বোতাম.
// Plain edit distance on Bangla and Latin spellings; no outside service.
import { items } from "../data/fabrics.js";
import { alias } from "./ai.js";

const clean = s => String(s || "").toLowerCase().normalize("NFC")
  .replace(/[\s\-–_.,/()]/g, "").replace(/[ািীুূৃেৈোৌ্ঁং]/g, m => m === "্" ? "" : m); // drop the joiner, keep vowels
function dist(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
const names = it => [it.bn, it.en, ...(it.bn.split(/[/()]/)), ...(alias[it.id] || [])].map(clean).filter(Boolean);

/** Best matches for what was typed, best first: [{ item, score }] with score 0 (exact) .. 1 */
export function findItems(query, { cat, limit = 6 } = {}) {
  const q = clean(query);
  const pool = cat ? items.filter(i => i.cat === cat) : items;
  if (!q) return pool.slice(0, limit).map(item => ({ item, score: 1 }));
  return pool.map(item => {
    let best = 1;
    for (const n of names(item)) {
      if (n.startsWith(q)) best = Math.min(best, 0);
      else if (n.includes(q)) best = Math.min(best, 0.1);
      else best = Math.min(best, dist(q, n.slice(0, Math.max(q.length, 2) + 1)) / Math.max(q.length, 3));
    }
    return { item, score: best };
  }).filter(x => x.score <= 0.5).sort((a, b) => a.score - b.score)
    .filter((x, _, all) => x.score <= all[0].score + 0.2) // a clear winner hides far-off guesses
    .slice(0, limit);
}
