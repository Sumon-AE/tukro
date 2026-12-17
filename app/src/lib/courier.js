// Couriers a seller can pick when shipping. Tukro is not linked to them yet (that needs each courier's merchant
// account and API key), so the seller gives either the tracking link from the courier's SMS (best: the buyer's
// "ট্র্যাক করুন" opens it straight away) or the tracking number (the buyer copies it into the courier's site).
// Wholesale sacks often go by Sundarban or SA Paribahan; "অন্য" lets the seller type any courier's name.
export const COURIERS = [
  { id: "sundarban", bn: "সুন্দরবন" },
  { id: "sa", bn: "এস এ পরিবহন" },
  { id: "steadfast", bn: "স্টেডফাস্ট", url: "https://steadfast.com.bd/" },
  { id: "pathao", bn: "পাঠাও", url: "https://merchant.pathao.com/", note: "পাঠাও-এর সাইটে “Track Your Order”-এ নম্বর দিন; ফোন নম্বরও চাইতে পারে।" },
  { id: "redx", bn: "রেডএক্স", url: "https://redx.com.bd/" },
  { id: "other", bn: "অন্য কুরিয়ার" }
];
export const courierOf = id => COURIERS.find(c => c.id === id);
export const courierName = o => o.courier === "other" ? (o.courierName || "অন্য কুরিয়ার") : (courierOf(o.courier)?.bn || o.courier || "");
// what the seller typed in the "number or link" box: a link from the courier's SMS, or a tracking number
const toLatin = s => String(s || "").replace(/[০-৯]/g, d => "০১২৩৪৫৬৭৮৯".indexOf(d));
export function readTracking(raw) {
  const t = toLatin(raw).trim();
  const link = t.match(/https?:\/\/[^\s"'<>]+/i)?.[0];
  if (link) return { trackUrl: link.replace(/^http:/i, "https:").slice(0, 300), trackNo: "" };
  return { trackUrl: "", trackNo: t.replace(/[^\w\-\/]/g, "").slice(0, 40) };
}
// the site a link goes to, shown to the buyer before they open it
export const hostOf = url => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };
