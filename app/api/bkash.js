// bKash sends the buyer back here after its page: /api/bkash?paymentID=...&status=success|failure|cancel
// We never trust the status in the address: a "success" is executed and checked with bKash first (see _bkash.js).
import { bkSettle } from "./_bkash.js";

export default async function handler(req, res) {
  const { paymentID = "", status = "" } = req.query || {};
  console.log("bkash return", JSON.stringify({ paymentID, status }));
  let r = { ok: false, orderId: "" };
  try { r = await bkSettle(paymentID, { execute: status === "success" }); } catch (e) { console.error("bkash", e); }
  const key = r.ok ? "paid=" : status === "cancel" ? "paycancel=" : "payfail=";
  res.writeHead(303, { Location: "/?" + key + encodeURIComponent(r.orderId || "") });
  res.end();
}
