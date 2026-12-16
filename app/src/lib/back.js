// The phone's back button, the way commercial apps handle it: back closes the open sheet,
// then leaves the inner screen for home; only on the home screen does it leave the app.
// Every open layer (screen, sheet, search result) pushes one browser history entry and
// registers how to close itself. Only the top layer answers a back press.
import { useEffect, useRef } from "react";

const stack = [];        // close functions, top layer last
let skip = 0;            // pops we caused ourselves (a layer closed by a button, not by back)
let pending = 0;         // entries waiting to be dropped; a layer opening in the same moment reuses one

if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    depth = Math.max(0, depth - 1);
    if (skip > 0) { skip--; return; }
    const top = stack.pop();
    if (top) return top.close();
    // on the home screen: the first back only warns, a second one within 2 seconds leaves
    if (!guard) return;
    if (Date.now() - lastWarn < 2000) { guard = null; leave(); return; }
    lastWarn = Date.now(); guard.warn();
    push({ tukro: "home" });
  });
}
let guard = null, lastWarn = 0;
// Where Tukro starts in this tab's history. A payment page (bKash, PayStation) adds its own pages to the tab, so
// leaving with a plain "back" would land on the payment page; instead we jump to whatever was before Tukro.
// We know our place exactly: this page's index when it loaded, plus the entries we pushed since (depth).
// A payment return keeps the start from before the payment; any other fresh load starts it here.
let depth = 0, loadIdx = 0;
function push(state) { history.pushState(state, ""); depth++; }
if (typeof window !== "undefined") {
  loadIdx = history.length - 1;
  try {    // a payment return (same tab) keeps the start from before the payment; any other fresh load starts here
    const payReturn = /[?&](paid|paycancel|payfail)=/.test(location.search);
    if (!payReturn || sessionStorage.getItem("tukro-start") === null) sessionStorage.setItem("tukro-start", String(loadIdx));
  } catch { /* storage blocked: plain back */ }
}
function leave() {
  let start = -1;
  try { start = Number(sessionStorage.getItem("tukro-start")); } catch {}
  const here = loadIdx + depth;
  if (!(start >= 0) || start > here) { history.back(); return; }
  const steps = here - Math.max(start - 1, 0);   // to the page before Tukro (or Tukro's very first page)
  if (steps > 1) history.go(-steps); else history.back();
}
// Call once at start with a function that shows the "press again to leave" message.
export function exitGuard(warn) {
  if (guard) { guard.warn = warn; return; }
  guard = { warn };
  push({ tukro: "home" });
}

// While `active` is true, back runs `close`. Closing by any other means removes the history entry.
export function useBack(active, close) {
  const ref = useRef(close);
  ref.current = close;
  useEffect(() => {
    if (!active) return;
    const layer = { close: () => { layer.gone = true; ref.current(); } };
    stack.push(layer);
    if (pending > 0) { pending--; history.replaceState({ tukro: stack.length }, ""); } // one layer swapped for another
    else push({ tukro: stack.length });
    return () => {
      if (layer.gone) return;                 // already closed by the back button
      const i = stack.indexOf(layer);
      if (i >= 0) stack.splice(i, 1);
      pending++;                              // closed by a button: drop its history entry too,
      setTimeout(() => { while (pending > 0) { pending--; skip++; history.back(); } }, 0); // unless a new layer took it
    };
  }, [active]);
}
