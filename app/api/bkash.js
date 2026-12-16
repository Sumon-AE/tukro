// bKash sends the buyer back here after its page: /api/bkash?paymentID=...&status=success|failure|cancel
// We answer at once with a small Tukro page ("confirming your payment…") so the buyer never stares at a frozen
// bKash screen; that page then asks us (?settle=1) to execute and check the payment with bKash, and opens
// /paydone.html with the result. We never trust the status in the address: a "success" is checked with bKash first.
import { bkSettle } from "./_bkash.js";

const page = (paymentID, status) => `<!doctype html><html lang="bn"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#1F3A93">
<title>পেমেন্ট নিশ্চিত হচ্ছে… · টুকরো</title><style>
body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;
background:#F3F4F7;color:#151A2C;font-family:"Hind Siliguri","Noto Sans Bengali",system-ui,sans-serif;text-align:center}
img{width:76px;height:76px;border-radius:20px;box-shadow:0 10px 30px rgba(31,58,147,.25)}
i{width:26px;height:26px;border-radius:50%;border:3px solid #dfe3ec;border-top-color:#1F3A93;animation:s .8s linear infinite}
b{font-size:18px}small{color:#5D6478;font-size:14px}@keyframes s{to{transform:rotate(360deg)}}
</style></head><body><img src="/icons/icon-192.png" alt=""><i></i><b>পেমেন্ট নিশ্চিত হচ্ছে…</b><small>বিকাশের সাথে মিলিয়ে দেখছি, কয়েক সেকেন্ড</small>
<script>
var q = "?settle=1&paymentID=" + encodeURIComponent(${JSON.stringify(paymentID)}) + "&status=" + encodeURIComponent(${JSON.stringify(status)});
fetch("/api/bkash" + q).then(function (r) { return r.json(); })
  .then(function (j) { location.replace("/paydone.html?k=" + j.k + "&o=" + encodeURIComponent(j.orderId || "")); })
  .catch(function () { location.replace("/paydone.html?k=payfail&o="); });
</script></body></html>`;

export default async function handler(req, res) {
  const q = req.query || {};
  // ids from bKash are letters, digits, "-" and "_"; drop anything else before it goes into the page
  const paymentID = String(q.paymentID || "").replace(/[^\w-]/g, "").slice(0, 80);
  const status = String(q.status || "").replace(/[^\w-]/g, "").slice(0, 20);
  const settle = q.settle || "";
  if (settle !== "1") {
    console.log("bkash return", JSON.stringify({ paymentID, status }));
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).send(page(paymentID, status));
  }
  let r = { ok: false, orderId: "" };
  try { r = await bkSettle(paymentID, { execute: status === "success" }); } catch (e) { console.error("bkash", e); }
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json({ k: r.ok ? "paid" : status === "cancel" ? "paycancel" : "payfail", orderId: r.orderId || "" });
}
