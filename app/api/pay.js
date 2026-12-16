// Online payment (bKash, Nagad, cards), sandbox mode: no real money moves.
// bKash orders go straight to bKash's own page (_bkash.js). Other methods, or bKash if it fails, go through
// PayStation or SSLCommerz (mentor's pick), in the order PAY_GATEWAY sets, so a slow gateway never blocks a buyer.
// Flow: the app places the order, then asks here to start a payment -> we open a gateway session and send
// the buyer to its page -> the gateway sends the buyer back here -> we ask the gateway ourselves whether the
// payment went through, for this order and this amount, and only then mark the order paid. The money waits
// with Tukro until the buyer has the goods (escrow).
// Env: SSLC_STORE_ID, SSLC_STORE_PASS (the public "testbox" store until ours is ready), SSLC_LIVE=1 only with a
//      real merchant account; PS_MERCHANT_ID, PS_PASSWORD (PayStation's public sandbox merchant by default);
//      PAY_GATEWAY = which to try, in order (default "sslcommerz,paystation"; "paystation,sslcommerz" puts
//      PayStation first; one name alone uses only that one); FIREBASE_SERVICE_ACCOUNT.
import { db, auth, FieldValue } from "./_admin.js";
import { bkStart, bkSettle } from "./_bkash.js";

const LIVE = process.env.SSLC_LIVE === "1";
const HOST = LIVE ? "https://securepay.sslcommerz.com" : "https://sandbox.sslcommerz.com";
const STORE = process.env.SSLC_STORE_ID || "testbox";
const PASS = process.env.SSLC_STORE_PASS || "qwerty";
export const config = { maxDuration: 30 };  // room for one gateway to time out and the other to answer

const ONLINE = ["bkash", "nagad", "card"];
const GATEWAYS = (process.env.PAY_GATEWAY || "sslcommerz,paystation").split(",").map(x => x.trim()).filter(x => x === "sslcommerz" || x === "paystation");
const PS_HOST = "https://sandbox.paystation.com.bd";
const PS_ID = process.env.PS_MERCHANT_ID || "104-1653730183";      // PayStation's published sandbox merchant
const PS_PASS = process.env.PS_PASSWORD || "gamecoderstorepass";

// every gateway sends the buyer back through /paydone.html, which hands the result to the app (see that page)
const done = (k, orderId) => "/paydone.html?k=" + k + "&o=" + encodeURIComponent(orderId || "");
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

// PayStation: start a checkout and return its page
async function psStart(o, invoice, me, base) {
  const form = new URLSearchParams({
    merchantId: PS_ID, password: PS_PASS, invoice_number: invoice, currency: "BDT",
    payment_amount: String(Number(o.total)), pay_with_charge: "0",          // the buyer pays exactly the order total
    reference: String(o.fabricBn || "jhut").slice(0, 60),
    cust_name: String(o.buyerName || "Tukro buyer").slice(0, 50), cust_phone: o.buyerPhone || "01700000000",
    cust_email: me.email || "buyer@tukro.app", cust_address: o.buyerArea || "Dhaka",
    callback_url: base + "ps&inv=" + encodeURIComponent(invoice)
  });
  const r = await fetch(PS_HOST + "/initiate-payment", { method: "POST", headers: { Accept: "application/json" }, body: form, signal: AbortSignal.timeout(15000) });
  const j = await r.json().catch(() => ({}));
  if (String(j.status_code) !== "200" || !j.payment_url) throw new Error("paystation: " + (j.message || r.status));
  return j.payment_url;
}

// PayStation: ask whether this invoice was really paid, in full, then mark the order paid
async function psMarkPaid(invoice) {
  const orderId = String(invoice || "").split("-")[0];
  if (!orderId) return { ok: false, orderId };
  const ref = db().collection("orders").doc(orderId);
  const snap = await ref.get();
  if (!snap.exists) return { ok: false, orderId };
  const o = snap.data();
  if (o.paid) return { ok: true, orderId };
  if (o.tranId !== invoice) return { ok: false, orderId };
  const r = await fetch(PS_HOST + "/transaction-status", { method: "POST", headers: { merchantId: PS_ID, Accept: "application/json" }, body: new URLSearchParams({ invoice_number: invoice }), signal: AbortSignal.timeout(15000) });
  const j = await r.json().catch(() => ({}));
  const d = j.data || {};
  // one log line per check (no card or wallet data is ever in this response), so a failed payment can be traced
  console.log("paystation status", JSON.stringify({ code: j.status_code, msg: j.message, inv: d.invoice_number, trx: d.trx_status, amt: d.payment_amount, want: o.total, method: d.payment_method }));
  const ok = String(j.status_code) === "200" && ["success", "successful"].includes(String(d.trx_status || "").toLowerCase())  // PayStation answers "successful"
    && d.invoice_number === invoice && Math.abs(Number(d.payment_amount) - Number(o.total)) < 1;
  if (!ok) return { ok: false, orderId };
  await ref.update({ paid: true, payRef: d.trx_id || invoice, payVia: d.payment_method || "", paidAt: FieldValue.serverTimestamp() });
  return { ok: true, orderId };
}

// SSLCommerz: start a session and return its page
async function sslStart(o, tranId, orderId, me, base) {
  const form = new URLSearchParams({
    store_id: STORE, store_passwd: PASS, total_amount: Number(o.total).toFixed(2), currency: "BDT", tran_id: tranId,
    success_url: base + "success", fail_url: base + "fail", cancel_url: base + "cancel", ipn_url: base + "ipn",
    product_name: String(o.fabricBn || "jhut").slice(0, 100), product_category: "Garment jhut", product_profile: "physical-goods",
    shipping_method: "NO", num_of_item: "1",
    cus_name: String(o.buyerName || "Tukro buyer").slice(0, 50), cus_email: me.email || "buyer@tukro.app",
    cus_phone: o.buyerPhone || "01700000000", cus_add1: o.buyerArea || "Dhaka", cus_city: "Dhaka", cus_postcode: "1216", cus_country: "Bangladesh",
    value_a: orderId,
    // open straight on the method the buyer chose in the app (SSLCommerz has no Nagad key, so Nagad shows all wallets)
    multi_card_name: { bkash: "bkash", nagad: "mobilebank", card: "visacard,mastercard,amexcard" }[o.pay] || ""
  });
  // 6 seconds: long enough for a normal answer, short enough to switch gateways before the buyer gives up
  const r = await fetch(HOST + "/gwprocess/v4/api.php", { method: "POST", body: form, signal: AbortSignal.timeout(6000) });
  const j = await r.json().catch(() => ({}));
  if (j.status !== "SUCCESS" || !j.GatewayPageURL) throw new Error("sslcommerz: " + (j.failedreason || r.status));
  return j.GatewayPageURL;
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
      // paid on PayStation before but the app missed it (the buyer closed the tab, or a slow return): check that
      // invoice first, so the buyer is never asked to pay twice
      if (String(o.tranId || "").endsWith("p") && (await psMarkPaid(o.tranId).catch(() => ({}))).ok)
        return res.status(200).json({ paid: true });
      if (o.bkPaymentId && String(o.tranId || "").endsWith("b") && (await bkSettle(o.bkPaymentId, { execute: false }).catch(() => ({}))).ok)
        return res.status(200).json({ paid: true });
      const base = origin(req) + "/api/pay?step=";
      // try each gateway in turn; each try gets its own transaction number so a late answer can't pay twice
      let last = "";
      const order = GATEWAYS.length ? GATEWAYS : ["sslcommerz", "paystation"];
      // a bKash order tries bKash's own page first (set BKASH_DIRECT=0 in Vercel to switch this off)
      const tries = o.pay === "bkash" && process.env.BKASH_DIRECT !== "0" ? ["bkash", ...order] : order;
      for (const g of tries) {
        try {
          if (g === "bkash") {
            const invoice = orderId + "-" + Date.now() + "b";
            const b = await bkStart(o, invoice, origin(req) + "/api/bkash");
            await ref.update({ tranId: invoice, bkPaymentId: b.paymentID });
            return res.status(200).json({ url: b.url, via: g });
          }
          if (g === "sslcommerz") {
            const tranId = orderId + "-" + Date.now();
            await ref.update({ tranId });
            return res.status(200).json({ url: await sslStart(o, tranId, orderId, me, base), via: g });
          }
          const invoice = orderId + "-" + Date.now() + "p";
          await ref.update({ tranId: invoice });
          // PayStation always shows every method, so tell the buyer where their choice is on that page
          const hint = { bkash: "পরের পেজে M-Banking → বিকাশ চাপুন", nagad: "পরের পেজে M-Banking → নগদ চাপুন", card: "পরের পেজে Cards চাপুন" }[o.pay] || "";
          return res.status(200).json({ url: await psStart(o, invoice, me, base), via: g, hint });
        } catch (e) { console.error(g, e); last = String(e.message || e); }
      }
      return res.status(502).json({ error: "gateway: " + last });
    }
    if (step === "ipn") { const r = await markPaid(req.body || {}); return res.status(200).json(r); }
    if (step === "success") {
      const r = await markPaid(req.body || {});
      res.writeHead(303, { Location: done(r.ok ? "paid" : "payfail", r.orderId) }); return res.end();
    }
    if (step === "ps") {            // PayStation sends the buyer back here, paid or not; we check for ourselves
      console.log("paystation return", JSON.stringify({ inv: req.query.inv, status: req.query.status, trx: req.query.trx_id }));
      const r = await psMarkPaid(req.query.inv);
      const cancelled = /cancel/i.test(String(req.query.status || ""));
      res.writeHead(303, { Location: done(r.ok ? "paid" : cancelled ? "paycancel" : "payfail", r.orderId) }); return res.end();
    }
    if (step === "fail" || step === "cancel") {
      const orderId = String((req.body || {}).tran_id || "").split("-")[0];
      res.writeHead(303, { Location: done(step === "cancel" ? "paycancel" : "payfail", orderId) }); return res.end();
    }
    return res.status(400).json({ error: "unknown step" });
  } catch (e) {
    console.error(e);
    if (step === "init") return res.status(500).json({ error: String(e.message || e) });
    res.writeHead(303, { Location: done("payfail", "") }); return res.end();
  }
}
