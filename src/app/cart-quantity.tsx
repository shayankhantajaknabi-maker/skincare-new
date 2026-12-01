"use client";

import { getCartQuantityLimit, resolveCartKey, useCart, type CartItem } from "./cart-provider";

export default function CartQuantity({
  item,
  disabled = false,
}: {
  item: CartItem;
  disabled?: boolean;
}) {
  const { items, updateQuantity } = useCart();
  const itemKey = resolveCartKey(item);

  return (
    <div className="nm-quantity" role="group" aria-label={`Quantity for ${item.name}`}>
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={disabled || item.quantity <= 1}
        onClick={() => updateQuantity(itemKey, item.quantity - 1)}
      >
        −
      </button>
      <span aria-live="polite">{item.quantity}</span>
      <button
        type="button"
        aria-label="Increase quantity"
        disabled={disabled || item.quantity >= getCartQuantityLimit(item, items)}
        onClick={() => updateQuantity(itemKey, item.quantity + 1)}
      >
        +
      </button>
    </div>
  );
}
