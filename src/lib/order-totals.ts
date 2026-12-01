export const FREE_SHIPPING_MINIMUM = 3000;

export function calculateOrderTotals(subtotal: number, discountPercent = 0) {
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const deliveryFee = discountedSubtotal >= FREE_SHIPPING_MINIMUM ? 0 : 200;

  return { discountAmount, deliveryFee, grandTotal: discountedSubtotal + deliveryFee };
}
