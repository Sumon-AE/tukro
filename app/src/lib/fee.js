// Tukro's earning: a 3% fee on each finished deal, paid by the seller (as on Daraz). The buyer pays the
// price they see. Paid online, the money waits with Tukro until the buyer has the goods, then the seller
// gets it less the fee. Cash on delivery: the fee is added to the seller's dues, settled at month end.
// The same 3% is checked by the database rules, so nobody can write a different fee.
export const FEE_RATE = 0.03;
export const feeOf = total => Math.round((Number(total) || 0) * FEE_RATE);
// older orders were made before the fee was stored: work it out the same way
export const orderFee = o => o.fee ?? feeOf(o.total);
export const payoutOf = o => (Number(o.total) || 0) - orderFee(o);
