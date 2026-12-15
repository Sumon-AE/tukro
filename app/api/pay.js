// Online payment through SSLCommerz (bKash, Nagad, cards), sandbox mode: no real money moves.
// Flow: the app places the order, then asks here to start a payment -> we open an SSLCommerz session and
// send the buyer to its page -> SSLCommerz sends the buyer back to step=success|fail|cancel (and calls
// step=ipn server to server) -> we check the payment with SSLCommerz's validation API ourselves and only
// then mark the order paid. The money waits with Tukro until the buyer has the goods (escrow).
// Env: SSLC_STORE_ID, SSLC_STORE_PASS (sandbox store; the public "testbox" store until ours is ready),
//      SSLC_LIVE=1 only once there is a real merchant account, FIREBASE_SERVICE_ACCOUNT.
import { db, auth, FieldValue } from "./_admin.js";

const LIVE = process.env.SSLC_LIVE === "1";
const HOST = LIVE ? "https://securepay.sslcommerz.com" : "https://sandbox.sslcommerz.com";
const STORE = process.env.SSLC_STORE_ID || "testbox";
const PASS = process.env.SSLC_STORE_PASS || "qwerty";
const ONLINE = ["bkash", "nagad", "card"];

const origin = req => (req.headers["x-forwarded-proto"] || "https") + "://" + req.headers.host;

// Ask SSLCommerz whether a payment really went through, and that it is for this order and amount
async function verified(valId, order) {
  const u = `${HOST}/validator/api/validationserverAPI.php?val_id=${encodeURIComponent(valId)}&store_id=${encodeURIComponent(STORE)}&store_passwd=${encodeURIComponent(PASS)}&format=json`;
  const r = await fetch(u); if (!r.ok) return null;
  const v = await r.json();
  const ok = (v.status === "VALID" || v.status === "VALIDATED") && v.tran_id === order.tranId
    && v.currency_type === "BDT" && Math.abs(Number(v.currency_amount) - Number(order.total)) < 1;
  return ok ? v : null;
}

async function markPaid(body) {
  const tranId = body.tran_id || "", valId = body.val_id || "";
  const orderId = tranId.split("-")[0];
  if (!orderId || !valId) return { ok: false, orderId };
  const ref = db().collection("orders").doc(orderId);
  const snap = await ref.get();
  if (!snap.exists) return { ok: false, orderId };
  const o = snap.data();
  if (o.paid) return { ok: true, orderId };               // IPN and the browser can both arrive: once is enough
  const v = await verified(valId, o);
  if (!v) return { ok: false, orderId };
  await ref.update({ paid: true, payRef: v.bank_tran_id || valId, payVia: v.card_issuer || v.card_type || "", paidAt: FieldValue.serverTimestamp() });
  return { ok: true, orderId };
}

export default async function handler(req, res) {
  const step = req.query.step || "";
  try {
    if (step === "init") {
      if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
      // who is asking: the app sends the buyer's Firebase ID token
      const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
      const me = await auth().verifyIdToken(token);
      const { orderId } = req.body || {};
      const ref = db().collection("orders").doc(String(orderId || ""));
      const snap = await ref.get();
      if (!snap.exists) return res.status(404).json({ error: "order not found" });
      const o = snap.data();
      if (o.buyerId !== me.uid) return res.status(403).json({ error: "not your order" });
      if (o.paid) return res.status(400).json({ error: "already paid" });
      if (o.status !== 0 || !ONLINE.includes(o.pay)) return res.status(400).json({ error: "this order is not for online payment" });
      const tranId = orderId + "-" + Date.now();
      await ref.update({ tranId });
      const base = origin(req) + "/api/pay?step=";
      const form = new URLSearchParams({
        store_id: STORE, store_passwd: PASS, total_amount: Number(o.total).toFixed(2), currency: "BDT", tran_id: tranId,
        success_url: base + "success", fail_url: base + "fail", cancel_url: base + "cancel", ipn_url: base + "ipn",
        product_name: String(o.fabricBn || "jhut").slice(0, 100), product_category: "Garment jhut", product_profile: "physical-goods",
        shipping_method: "NO", num_of_item: "1",
        cus_name: String(o.buyerName || "Tukro buyer").slice(0, 50), cus_email: me.email || "buyer@tukro.app",
        cus_phone: o.buyerPhone || "01700000000", cus_add1: o.buyerArea || "Dhaka", cus_city: "Dhaka", cus_postcode: "1216", cus_country: "Bangladesh",
        value_a: orderId
      });
      const r = await fetch(HOST + "/gwprocess/v4/api.php", { method: "POST", body: form });
      const j = await r.json().catch(() => ({}));
      if (j.status !== "SUCCESS" || !j.GatewayPageURL) return res.status(502).json({ error: "gateway: " + (j.failedreason || r.status) });
      return res.status(200).json({ url: j.GatewayPageURL });
    }
    if (step === "ipn") { const r = await markPaid(req.body || {}); return res.status(200).json(r); }
    if (step === "success") {
      const r = await markPaid(req.body || {});
      res.writeHead(303, { Location: "/?" + (r.ok ? "paid=" : "payfail=") + encodeURIComponent(r.orderId || "") }); return res.end();
    }
    if (step === "fail" || step === "cancel") {
      const orderId = String((req.body || {}).tran_id || "").split("-")[0];
      res.writeHead(303, { Location: "/?" + (step === "cancel" ? "paycancel=" : "payfail=") + encodeURIComponent(orderId) }); return res.end();
    }
    return res.status(400).json({ error: "unknown step" });
  } catch (e) {
    console.error(e);
    if (step === "init") return res.status(500).json({ error: String(e.message || e) });
    res.writeHead(303, { Location: "/?payfail=" }); return res.end();
  }
}
