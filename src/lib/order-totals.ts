export type DeliverySettings = {
  fee: number;
  freeShippingMinimum: number | null;
};

export const DEFAULT_DELIVERY_SETTINGS: DeliverySettings = {
  fee: 200,
  freeShippingMinimum: 3000,
};

export type OrderQuote = {
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  grandTotal: number;
};

export function calculateOrderTotals(
  subtotal: number,
  discountPercent = 0,
  delivery: DeliverySettings = DEFAULT_DELIVERY_SETTINGS
): OrderQuote {
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const qualifiesForFreeShipping =
    delivery.freeShippingMinimum !== null && discountedSubtotal >= delivery.freeShippingMinimum;
  const deliveryFee = qualifiesForFreeShipping ? 0 : delivery.fee;
  return { subtotal, discountAmount, deliveryFee, grandTotal: discountedSubtotal + deliveryFee };
}
