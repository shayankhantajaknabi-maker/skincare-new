"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

export type CartProduct = {
  _id: string;
  name: string;
  slug: string;
  price: number;
  stock: number;
  stockUnits?: number;
  image?: string;
  packSize?: number;
  cartKey?: string;
};

export type CartItem = CartProduct & {
  quantity: number;
};

export function resolveCartKey(item: Pick<CartProduct, "_id" | "packSize" | "cartKey">) {
  return item.cartKey || `${item._id}::pack-${item.packSize || 1}`;
}

export function getCartQuantityLimit(product: CartProduct, items: CartItem[]) {
  const key = resolveCartKey(product);
  const packSize = product.packSize || 1;
  const siblings = items.filter((item) => item._id === product._id);
  const knownStock = product.stockUnits ?? (packSize === 1 ? product.stock : undefined)
    ?? siblings.find((item) => item.stockUnits !== undefined)?.stockUnits
    ?? siblings.find((item) => !item.packSize || item.packSize === 1)?.stock;
  // Old carts only store how many whole packs were available.
  const stockUnits = knownStock ?? siblings.reduce(
    (units, item) => Math.max(units, item.stock * (item.packSize || 1)),
    product.stock * packSize
  );
  const otherUnits = siblings.reduce((units, item) =>
    resolveCartKey(item) === key ? units : units + item.quantity * (item.packSize || 1), 0);
  return Math.max(0, Math.floor((stockUnits - otherUnits) / packSize));
}

export type AppliedPromo = {
  code: string;
  discountPercent: number;
  minimumOrderAmount?: number;
};

type CartContextType = {
  items: CartItem[];
  itemCount: number;
  stockIssue: CartItem | undefined;
  total: number;
  promo: AppliedPromo | null;
  savedPromo: AppliedPromo | null;
  promoNotice: string;
  setPromo: (promo: AppliedPromo | null) => void;
  addItem: (product: CartProduct, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [promo, setPromo] = useState<AppliedPromo | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const savedCart = localStorage.getItem("nm_skin_care_cart");
    const savedPromo = localStorage.getItem("nm_skin_care_promo");

    if (savedCart) {
      try {
        setItems(JSON.parse(savedCart));
      } catch {
        localStorage.removeItem("nm_skin_care_cart");
      }
    }

    if (savedPromo) {
      try {
        setPromo(JSON.parse(savedPromo));
      } catch {
        localStorage.removeItem("nm_skin_care_promo");
      }
    }

    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;

    localStorage.setItem("nm_skin_care_cart", JSON.stringify(items));

    if (promo) {
      localStorage.setItem("nm_skin_care_promo", JSON.stringify(promo));
    } else {
      localStorage.removeItem("nm_skin_care_promo");
    }
  }, [items, promo, loaded]);

  function addItem(product: CartProduct, quantity = 1) {
    const targetKey = resolveCartKey(product);
    setItems((current) => {
      const stockUnits = product.stockUnits ?? (product.packSize && product.packSize > 1 ? undefined : product.stock);
      const updated = stockUnits === undefined ? current : current.map((item) =>
        item._id === product._id ? { ...item, stockUnits } : item
      );
      const existing = updated.find((item) => resolveCartKey(item) === targetKey);
      const nextQuantity = Math.min(
        (existing?.quantity ?? 0) + quantity,
        getCartQuantityLimit(product, updated)
      );

      if (!existing) {
        return nextQuantity > 0
          ? [...updated, { ...product, stockUnits, cartKey: targetKey, quantity: nextQuantity }]
          : updated;
      }
      if (nextQuantity <= existing.quantity) return updated;
      return updated.map((item) => resolveCartKey(item) === targetKey
        ? { ...product, stockUnits, cartKey: targetKey, quantity: nextQuantity }
        : item
      );
    });
  }

  function removeItem(productIdOrKey: string) {
    setItems((current) =>
      current.filter(
        (item) =>
          resolveCartKey(item) !== productIdOrKey &&
          item._id !== productIdOrKey
      )
    );
  }

  function updateQuantity(productIdOrKey: string, quantity: number) {
    setItems((current) =>
      current.map((item) =>
        resolveCartKey(item) === productIdOrKey || item._id === productIdOrKey
          ? {
              ...item,
              quantity: Math.max(
                1,
                Math.min(quantity, Math.max(item.quantity, getCartQuantityLimit(item, current)))
              ),
            }
          : item
      )
    );
  }

  function clearCart() {
    setItems([]);
    setPromo(null);
  }

  const total = items.reduce((amount, item) => amount + item.price * item.quantity, 0);
  const promoNotice = promo && promo.minimumOrderAmount === undefined
    ? "Apply your saved promo code again to verify the discount."
    : promo?.minimumOrderAmount !== undefined && total < promo.minimumOrderAmount
      ? `${promo.code} requires a minimum subtotal of Rs. ${promo.minimumOrderAmount.toLocaleString()}.`
      : "";

  const stockIssue = items.find((item) =>
    items.some((sibling) =>
      sibling._id === item._id && (sibling.stockUnits !== undefined || (sibling.packSize || 1) === 1)
    ) && item.quantity > getCartQuantityLimit(item, items)
  );
  const value = useMemo(
    () => ({
      items,
      stockIssue,
      itemCount: items.reduce((count, item) => count + item.quantity, 0),
      total,
      promo: promoNotice ? null : promo,
      savedPromo: promo,
      promoNotice,
      setPromo,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
    }),
    [items, promo, promoNotice, stockIssue, total]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}