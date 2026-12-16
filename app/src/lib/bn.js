// Bangla digits and number words
export const bn = v => String(v).replace(/\d/g, d => "০১২৩৪৫৬৭৮৯"[d]);
export const toLatin = s => String(s).replace(/[০-৯]/g, d => "০১২৩৪৫৬৭৮৯".indexOf(d));
// what someone types in a number box, on a Bangla or an English keyboard: "২০" and "20" both give "20"
export const digitsOnly = (s, dot = false) => toLatin(s).replace(dot ? /[^\d.]/g : /[^\d]/g, "");
export const money = n => "৳" + bn(Math.round(n).toLocaleString("en-IN"));
// a quantity in Bangla digits with the thousands comma: 1000 -> ১,০০০, 12.5 -> ১২.৫
export const num = n => bn((Math.round(Number(n) * 10) / 10 || 0).toLocaleString("en-IN", { maximumFractionDigits: 1 }));

const units = { "দেড়":1.5,"আড়াই":2.5,"এক":1,"দুই":2,"দু":2,"তিন":3,"চার":4,"পাঁচ":5,"ছয়":6,"ছয়":6,"সাত":7,"আট":8,"নয়":9,"নয়":9,"দশ":10,
  "এগারো":11,"বারো":12,"পনেরো":15,"বিশ":20,"পঁচিশ":25,"ত্রিশ":30,"চল্লিশ":40,"পঞ্চাশ":50,"ষাট":60,"সত্তর":70,"আশি":80,"নব্বই":90 };
// "দুইশো" -> 200, "দেড়শো" -> 150, "আড়াইশো" -> 250, "২০০" -> 200
export function parseBnNumber(word) {
  const w = toLatin(word).replace(/,/g, "");
  if (/^\d+(\.\d+)?$/.test(w)) return parseFloat(w);
  if (/^দেড়\s?শ/.test(w)) return 150;
  if (/^আড়াই\s?শ/.test(w)) return 250;
  const m = w.match(/^(.+?)\s?(শো|শ|শত)\s?(.*)$/);
  if (m && units[m[1]] != null) return units[m[1]] * 100 + (units[m[3]] || 0);
  if (/^(একশো|একশ)/.test(w)) return 100;
  if (/^হাজার/.test(w)) return 1000;
  return units[w] ?? null;
}
