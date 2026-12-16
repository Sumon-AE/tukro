// Starts an online payment for an order (bKash, Nagad or card through SSLCommerz or PayStation, sandbox for now):
// the server opens the payment page and we go there. The buyer comes back to /?paid=ID (or payfail/paycancel).
import { auth, isLive } from "./firebase";
import { markPaidLocal } from "./store";
import { cover } from "./cover";
import { hereIndex } from "./back";

export const ONLINE = ["bkash", "nagad", "card"];

export async function startPayment(orderId) {
  if (!isLive) { markPaidLocal(orderId); location.search = "?paid=" + orderId; return; } // local mode: pretend it went through
  cover("নিরাপদ পেমেন্ট পেজ খুলছে…", "অর্ডার জমা হয়ে গেছে। কয়েক সেকেন্ড লাগতে পারে, অ্যাপ বন্ধ করবেন না।");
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
      cover(j.hint, "এখনই পেমেন্ট পেজ খুলছে…");
      await new Promise(r => setTimeout(r, 1400));
    }
    try { sessionStorage.setItem("tukro-pay-from", String(hereIndex())); sessionStorage.setItem("tukro-pay-open", orderId); } catch {} // where to come back to
    location.href = j.url;     // the cover stays up until the payment page replaces this one
  } catch (e) { cover(""); throw e; }
}
