// Starts an online payment for an order (bKash, Nagad or card through SSLCommerz or PayStation, sandbox for now):
// the server opens the payment page and we go there. The buyer comes back to /?paid=ID (or payfail/paycancel).
import { auth, isLive } from "./firebase";
import { markPaidLocal } from "./store";

export const ONLINE = ["bkash", "nagad", "card"];

// A full-screen "opening the payment page" cover, so the wait for the gateway never looks like a frozen app
function cover(on) {
  let el = document.getElementById("pay-cover");
  if (!on) { el?.remove(); return; }
  if (el) return;
  el = document.createElement("div");
  el.id = "pay-cover"; el.className = "pay-cover"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite");
  el.innerHTML = '<div class="pay-box"><span class="pay-spin" aria-hidden="true"></span><b>নিরাপদ পেমেন্ট পেজ খুলছে…</b><small>অর্ডার জমা হয়ে গেছে। কয়েক সেকেন্ড লাগতে পারে, অ্যাপ বন্ধ করবেন না।</small></div>';
  document.body.appendChild(el);
}
// coming back with the browser's back button from the gateway: take the cover away
if (typeof window !== "undefined") window.addEventListener("pageshow", () => cover(false));

export async function startPayment(orderId) {
  if (!isLive) { markPaidLocal(orderId); location.search = "?paid=" + orderId; return; } // local mode: pretend it went through
  cover(true);
  try {
    const token = await auth.currentUser.getIdToken();
    const r = await fetch("/api/pay?step=init", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ orderId })
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.paid) { location.search = "?paid=" + orderId; return; } // it was already paid: just show it
    if (!r.ok || !j.url) throw new Error("টাকা দেওয়ার পেজ খোলা যায়নি। একটু পরে আবার চেষ্টা করুন, বা ক্যাশ অন ডেলিভারি বেছে নিন।");
    if (j.hint) {             // where to tap on the gateway's page; shown for a moment before it opens
      const b = document.querySelector("#pay-cover b"); if (b) b.textContent = j.hint;
      await new Promise(r => setTimeout(r, 1400));
    }
    location.href = j.url;     // the cover stays up until the payment page replaces this one
  } catch (e) { cover(false); throw e; }
}
