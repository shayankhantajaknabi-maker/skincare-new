"use client";

import Image from "next/image";
import Link from "next/link";
import CartQuantity from "@/app/cart-quantity";
import { resolveCartKey, useCart } from "@/app/cart-provider";
import StoreFooter from "@/app/store-footer";
import StoreHeader from "@/app/store-header";
import { calculateOrderTotals, type DeliverySettings } from "@/lib/order-totals";
import { formatPrice } from "@/lib/format-price";

export default function CartClient({ settings }: { settings: DeliverySettings }) {
  const {
    items,
    total,
    promo,
    promoNotice,
    stockIssue,
    removeItem,
  } = useCart();

  const { discountAmount, deliveryFee, grandTotal } = calculateOrderTotals(total, promo?.discountPercent, settings);

  return (
    <div>
      <StoreHeader />

      <main className="nm-cart-page">
        <div className="nm-container">
          <div className="nm-breadcrumb">
            <Link href="/">
              Home
            </Link>

            <span>/</span>

            <span>
              Cart
            </span>
          </div>

          <div className="nm-cart-heading">
            <h1>
              Your Cart
            </h1>

            <Link
              href="/shop"
              className="nm-button nm-button-primary"
            >
              Continue Shopping
            </Link>
          </div>

          {items.length === 0 ? (
            <section className="nm-empty-cart">
              <h2>
                Your cart is empty
              </h2>

              <p>
                Browse our products and find
                what fits your routine.
              </p>

              <Link
                href="/shop"
                className="nm-button nm-button-primary"
              >
                Shop ORINOCA NATURAL
              </Link>
            </section>
          ) : (
            <div className="nm-cart-grid">
              <section className="nm-cart-items">
                <div className="nm-cart-table-head">
                  <span>
                    Product
                  </span>

                  <span>
                    Price
                  </span>

                  <span>
                    Quantity
                  </span>
                </div>

                {items.map((item) => {
                  const itemKey = resolveCartKey(item);

                  return (
                  <article
                    key={itemKey}
                    className="nm-cart-item"
                  >
                    <div className="nm-cart-product">
                      <div className="nm-cart-image">
                        {item.image ? (
                          <Image
                            src={item.image}
                            alt={item.name}
                            width={96}
                            height={96}
                            unoptimized
                          />
                        ) : (
                          <span>
                            ON
                          </span>
                        )}
                      </div>

                      <div>
                        <h2>
                          {item.name}
                        </h2>

                        <p>
                          ORINOCA NATURAL
                        </p>
                      </div>
                    </div>

                    <p className="nm-cart-price">
                      {formatPrice(
                        item.price
                      )}
                    </p>

                    <div className="nm-cart-actions">
                      <CartQuantity item={item} />

                      <button
                        type="button"
                        className="nm-remove-button"
                        aria-label={`Remove ${item.name}`}
                        onClick={() =>
                          removeItem(
                            itemKey
                          )
                        }
                      >
                        ×
                      </button>
                    </div>
                  </article>
                  );
                })}
              </section>

              <aside className="nm-order-summary">
                <h2>
                  Order Summary
                </h2>

                <div className="nm-summary-row">
                  <span>
                    Subtotal (
                    {items.length}{" "}
                    {items.length === 1
                      ? "item"
                      : "items"}
                    )
                  </span>

                  <span>
                    {formatPrice(total)}
                  </span>
                </div>

                {promo && (
                  <div className="nm-summary-row">
                    <span>Discount ({promo.code})</span>
                    <span>−{formatPrice(discountAmount)}</span>
                  </div>
                )}

                <div className="nm-summary-row">
                  <span>
                    Shipping
                  </span>

                  <span>
                    {deliveryFee === 0
                      ? "Free"
                      : formatPrice(
                          deliveryFee
                        )}
                  </span>
                </div>

                <div className="nm-summary-total">
                  <span>
                    Total
                  </span>

                  <strong>
                    {formatPrice(
                      grandTotal
                    )}
                  </strong>
                </div>

                {stockIssue ? (
                  <p className="nm-free-shipping-note" role="status">
                    Reduce or remove {stockIssue.name} to stay within available stock.
                  </p>
                ) : (
                  <Link href="/checkout" className="nm-button nm-button-primary nm-checkout-button">
                    Proceed to Checkout
                  </Link>
                )}

                {promoNotice && <p className="nm-free-shipping-note" role="status">{promoNotice}</p>}
                {(deliveryFee === 0 || settings.freeShippingMinimum !== null) && (
                  <p className="nm-free-shipping-note">
                    {deliveryFee === 0
                      ? "Shipping is free for this order."
                      : `Free shipping on orders of ${formatPrice(settings.freeShippingMinimum)} or more after discounts.`}
                  </p>
                )}
              </aside>
            </div>
          )}
        </div>
      </main>

      <StoreFooter
        ctaTitle="Not done browsing?"
        ctaDescription="Explore the ORINOCA NATURAL collection and discover what fits your routine."
        ctaButtonText="Back to Shop"
        ctaHref="/shop"
      />
    </div>
  );
}