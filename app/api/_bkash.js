// bKash Tokenized Checkout, straight to bKash's own page (sandbox: no real money moves).
// Flow: grant a token -> create a payment for this order -> the buyer approves on bKash's page -> bKash sends the
// buyer to /api/bkash -> we execute the payment and check, with bKash, that it completed for this invoice and
// this amount; only then is the order marked paid.
// Env (all optional): BKASH_BASE, BKASH_USERNAME, BKASH_PASSWORD, BKASH_APP_KEY, BKASH_APP_SECRET.
// The defaults are bKash's public sandbox credentials; a live merchant account replaces them in Vercel.
import { db, FieldValue } from "./_admin.js";

const BASE = process.env.BKASH_BASE || "https://tokenized.sandbox.bka.sh/v1.2.0-beta";
const USER = process.env.BKASH_USERNAME || "sandboxTokenizedUser02";
const PASS = process.env.BKASH_PASSWORD || "sandboxTokenizedUser02@12345";
const KEY = process.env.BKASH_APP_KEY || "4f6o0cjiki2rfm34kfdadl1eqq";
const SECRET = process.env.BKASH_APP_SECRET || "2is7hdktrekvrbljjh44ll3d9l1dtjo4pasmjvs5vl5qr3fug4b";

let cached = { token: "", until: 0 };     // a grant lasts an hour; reuse it while this function stays warm
async function token() {
  if (cached.token && Date.now() < cached.until) return cached.token;
  const r = await fetch(BASE + "/tokenized/checkout/token/grant", {
    method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json", username: USER, password: PASS },
    body: JSON.stringify({ app_key: KEY, app_secret: SECRET }), signal: AbortSignal.timeout(10000)
  });
  const j = await r.json().catch(() => ({}));
  if (!j.id_token) throw new Error("bkash grant: " + (j.statusMessage || j.msg || r.status));
  cached = { token: j.id_token, until: Date.now() + 50 * 60 * 1000 };
  return j.id_token;
}

async function call(path, body) {
  const r = await fetch(BASE + path, {
    method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: await token(), "X-APP-Key": KEY },
    body: JSON.stringify(body), signal: AbortSignal.timeout(12000)
  });
  return r.json().catch(() => ({}));
}

// start a payment; returns bKash's page and the payment id we must remember for the return
export async function bkStart(o, invoice, callbackURL) {
  const j = await call("/tokenized/checkout/create", {
    mode: "0011", payerReference: String(o.buyerPhone || "tukro").slice(0, 20), callbackURL,
    amount: Number(o.total).toFixed(2), currency: "BDT", intent: "sale", merchantInvoiceNumber: invoice
  });
  if (!j.bkashURL || !j.paymentID) throw new Error("bkash create: " + (j.statusMessage || j.statusCode || "no url"));
  return { url: j.bkashURL, paymentID: j.paymentID };
}

// after the buyer comes back (or asks to pay again): finish the payment if needed, check it, mark the order paid
export async function bkSettle(paymentID, { execute = true } = {}) {
  const snap = await db().collection("orders").where("bkPaymentId", "==", String(paymentID || "")).limit(1).get();
  if (snap.empty) return { ok: false, orderId: "" };
  const doc = snap.docs[0], o = doc.data(), orderId = doc.id;
  if (o.paid) return { ok: true, orderId };
  let j = execute ? await call("/tokenized/checkout/execute", { paymentID }) : {};
  if (j.transactionStatus !== "Completed") j = await call("/tokenized/checkout/payment/status", { paymentID }); // already executed, or a slow answer
  console.log("bkash status", JSON.stringify({ code: j.statusCode, msg: j.statusMessage, st: j.transactionStatus, inv: j.merchantInvoiceNumber, amt: j.amount, want: o.total }));
  const ok = j.transactionStatus === "Completed" && j.merchantInvoiceNumber === o.tranId && Math.abs(Number(j.amount) - Number(o.total)) < 1;
  if (!ok) return { ok: false, orderId };
  await doc.ref.update({ paid: true, payRef: j.trxID || paymentID, payVia: "bkash", paidAt: FieldValue.serverTimestamp() });
  return { ok: true, orderId };
}
