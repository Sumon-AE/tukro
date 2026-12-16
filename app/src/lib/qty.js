// How much can be ordered, and the seller's own bulk discount.
// Smallest order per unit, the way wholesale shops sell: 5 kg, 10 gaz, 1 gross, 5 dozen, 50 pieces...
// A seller may add "X or more: Y taka less per unit" when listing; Firestore rules check the same sums.
import { num } from "./bn.js";
import { itemById, unitName } from "../data/fabrics.js";
// "১৫০ কেজি, ১০ গ্রোস": wanted amounts, each unit added up on its own, named the item's way
export const qtyText = (qtyBy = {}, itemId) => Object.entries(qtyBy).filter(([, q]) => q > 0)
  .map(([u, q]) => `${num(q)} ${unitName(itemById(itemId), u)}`).join(", ");

export const STEP = { kg: 5, gaz: 10, gross: 1, dozen: 5, piece: 50, cone: 10, roll: 1, bosta: 1 };
export const unitIdOf = l => l.unit || itemById(l.fabricId)?.unit || "kg";
export const stepOf = l => STEP[unitIdOf(l)] || 5;
// the smallest order: the usual step, or all that is left if less than that remains
export const minOrder = l => Math.min(stepOf(l), l.kgLeft ?? Infinity);
export const bulkOf = l => {
  const min = Number(l.bulkMin), off = Number(l.bulkOff);
  return min > 0 && off > 0 && off < Number(l.price) ? { min, off } : null;
};
// price per unit for this many: lower once the order reaches the seller's bulk amount
export const unitPrice = (l, qty) => { const b = bulkOf(l); return b && qty >= b.min ? l.price - b.off : l.price; };
