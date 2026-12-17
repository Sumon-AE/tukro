// Couriers a seller can pick when shipping. Tukro is not linked to them yet (that needs each courier's merchant
// account and API key), so the buyer gets the courier's name and tracking number, a copy button, and the
// courier's own website, where tracking is done with that number.
export const COURIERS = [
  { id: "steadfast", bn: "স্টেডফাস্ট", url: "https://steadfast.com.bd/" },
  { id: "pathao", bn: "পাঠাও", url: "https://merchant.pathao.com/", note: "পাঠাও-এর সাইটে “Track Your Order”-এ নম্বর দিন; ফোন নম্বরও চাইতে পারে।" },
  { id: "redx", bn: "রেডএক্স", url: "https://redx.com.bd/" },
  { id: "other", bn: "অন্য কুরিয়ার" }
];
export const courierOf = id => COURIERS.find(c => c.id === id);
