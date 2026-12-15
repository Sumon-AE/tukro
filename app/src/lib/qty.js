import { num } from "./bn.js";
import { itemById, unitName } from "../data/fabrics.js";
// "১৫০ কেজি, ১০ গ্রোস": wanted amounts, each unit added up on its own, named the item's way
export const qtyText = (qtyBy = {}, itemId) => Object.entries(qtyBy).filter(([, q]) => q > 0)
  .map(([u, q]) => `${num(q)} ${unitName(itemById(itemId), u)}`).join(", ");
