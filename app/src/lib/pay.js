// Starts an online payment for an order (bKash, Nagad or card through SSLCommerz, sandbox for now):
// the server opens the payment page and we go there. The buyer comes back to /?paid=ID (or payfail/paycancel).
import { auth, isLive } from "./firebase";
import { markPaidLocal } from "./store";

export const ONLINE = ["bkash", "nagad", "card"];

export async function startPayment(orderId) {
  if (!isLive) { markPaidLocal(orderId); location.search = "?paid=" + orderId; return; } // local mode: pretend it went through
  const token = await auth.currentUser.getIdToken();
  const r = await fetch("/api/pay?step=init", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify({ orderId })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.url) throw new Error("টাকা দেওয়ার পেজ খোলা যায়নি। একটু পরে আবার চেষ্টা করুন, বা ক্যাশ অন ডেলিভারি বেছে নিন।");
  location.href = j.url;
}
