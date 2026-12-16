// Coming back from a payment page, in every way a phone can do it.
// In an installed app, Chrome opens the payment page in a separate small window (the one with ✕ on top); in a
// browser tab it opens in the same tab. Either way the result is written to localStorage (shared by both
// windows) by /paydone.html, and the app reads it when it is shown again. No reloads, no guessing.
const PEND = "tukro-pay", DONE = "tukro-pay-done", FRESH = 30 * 60 * 1000;
const read = k => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v && Date.now() - v.at < FRESH ? v : null; } catch { return null; } };

export const standalone = () => typeof window !== "undefined" &&
  (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);

// before going to the payment page
export function markPending(orderId, popup = false) {
  try { localStorage.removeItem(DONE); localStorage.setItem(PEND, JSON.stringify({ o: orderId, mode: standalone() ? "standalone" : "browser", popup, at: Date.now() })); } catch {}
}
export const pending = () => read(PEND);
export const done = () => read(DONE);
export function clearPay() { try { localStorage.removeItem(PEND); localStorage.removeItem(DONE); } catch {} }

export const MSG = {
  paid: "টাকা জমা হয়েছে, ধন্যবাদ! বিক্রেতা এখন মাল পাঠাবেন। (পরীক্ষামূলক পেমেন্ট)",
  paycancel: "পেমেন্ট বাতিল করেছেন। অর্ডারটা “আমার অর্ডার”-এ আছে, চাইলে পরে টাকা দিতে পারবেন।",
  payfail: "পেমেন্ট হয়নি। “আমার অর্ডার” থেকে আবার চেষ্টা করুন।",
  unfinished: "পেমেন্ট শেষ হয়নি। চাইলে “পরিশোধ করুন” চেপে আবার দিন।"
};
