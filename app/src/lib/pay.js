// Starts an online payment for an order (bKash, Nagad or card, through bKash itself, PayStation or SSLCommerz;
// sandbox for now).
// The payment runs in its own window, opened the moment the buyer taps (phones only allow a window opened by a
// tap): first /paywait.html, which then goes on to the payment page. The app's window stays where it is, so the
// phone's Back button never lands on a payment page, and the result shows here the moment that window closes.
// If the phone refuses a new window, the payment opens in this window instead, as before.
import { auth, isLive } from "./firebase";
import { markPaidLocal } from "./store";
import { cover } from "./cover";
import { markPending } from "./payreturn";

export const ONLINE = ["bkash", "nagad", "card"];
// Nagad opens its test (sandbox) payments only to merchants it has approved, with a phone number it registers.
// Until Tukro's own merchant account is ready, Nagad is shown but switched off, with the reason, instead of failing.
export const PAY_OFF = {
  nagad: "নগদের টেস্ট পেমেন্ট চালু করতে নগদের নিজের অনুমোদন লাগে, যা শুধু মার্চেন্ট অ্যাকাউন্টে দেয়। টুকরো-র মার্চেন্ট অ্যাকাউন্ট হলেই নগদ চালু হবে। এখন বিকাশ, কার্ড বা ক্যাশ অন ডেলিভারি বেছে নিন।"
};
const GO = "tukro-pay-go";
const tell = v => { try { localStorage.setItem(GO, JSON.stringify({ ...v, at: Date.now() })); } catch {} };
// the app's own window learns the result through this event (App.jsx shows it)
export const showResult = (k, orderId) => window.dispatchEvent(new CustomEvent("tukro-pay", { detail: { k, o: orderId } }));

// Call straight inside the tap, before any await. Returns a handle for startPayment, or null (local mode or blocked).
export function openPayWindow() {
  if (!isLive) return null;
  const n = Math.random().toString(36).slice(2, 10);
  let win = null;
  try { localStorage.removeItem(GO); win = window.open("/paywait.html?n=" + n, "tukro-pay"); } catch {}
  return win ? { win, n } : null;
}
// nothing to pay after all (the order failed): close the waiting window, or tell it what happened
export function closePayWindow(pw, msg = "") {
  if (!pw) return;
  tell({ n: pw.n, close: true, msg });
  try { pw.win.close(); } catch {}
}

export async function startPayment(orderId, pw = null) {
  if (!isLive) { markPaidLocal(orderId); showResult("paid", orderId); return "done"; } // local mode: pretend it went through
  const popup = !!pw && !pw.win.closed;
  if (!popup) cover("নিরাপদ পেমেন্ট পেজ খুলছে…", "অর্ডার জমা হয়ে গেছে। কয়েক সেকেন্ড লাগতে পারে, অ্যাপ বন্ধ করবেন না।");
  try {
    const token = await auth.currentUser.getIdToken();
    const r = await fetch("/api/pay?step=init", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ orderId })
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.paid) {                                 // it was already paid: just show it
      closePayWindow(pw); cover(""); showResult("paid", orderId); return "done";
    }
    if (!r.ok || !j.url) throw new Error("টাকা দেওয়ার পেজ খোলা যায়নি। একটু পরে আবার চেষ্টা করুন, বা ক্যাশ অন ডেলিভারি বেছে নিন।");
    markPending(orderId, popup);   // so the app knows, when it is shown again, which payment to look for
    if (popup) {
      tell({ n: pw.n, url: j.url, hint: j.hint || "" });
      if (pw.win.closed) showResult("unfinished", orderId);   // the buyer closed the window already
      return "popup";
    }
    if (j.hint) {                  // where to tap on the gateway's page; shown for a moment before it opens
      cover(j.hint, "এখনই পেমেন্ট পেজ খুলছে…");
      await new Promise(r => setTimeout(r, 1400));
    }
    location.href = j.url;         // the cover stays up until the payment page replaces this one
    return "away";
  } catch (e) {
    closePayWindow(pw, "পেমেন্ট পেজ খোলা যায়নি। অ্যাপে ফিরে আবার চেষ্টা করুন।"); cover(""); throw e;
  }
}
