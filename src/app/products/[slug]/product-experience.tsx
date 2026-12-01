"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCartQuantityLimit, resolveCartKey, useCart } from "@/app/cart-provider";
import { formatPrice } from "@/lib/format-price";
import { trackViewContent, trackAddToCart } from "@/lib/fpixel";
import styles from "./product-page.module.css";

export type PdpPackConfig = {
  packSize: 2 | 3;
  enabled: boolean;
  label: string;
  price: number;
  image: string;
};

export type PdpPackProduct = {
  _id: string;
  name: string;
  slug: string;
  category: string;
  shortDescription: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  images: string[];
  badge: string;
  packType: "single" | "twin" | "family";
  units: number;
  packOptions: PdpPackConfig[];
  benefits: string[];
  howToUse: {
    title: string;
    description: string;
    image?: string;
  }[];
};

export type PdpRelatedProduct = {
  _id: string;
  name: string;
  slug: string;
  category: string;
  shortDescription: string;
  price: number;
  images: string[];
};

type PackOption = {
  key: string;
  label: string;
  collectionTitle: string;
  subtitle: string;
  bottles: number;
  packSizeForOrder: number;
  hasCustomPackImage: boolean;
  packImage: string;
  price: number;
  compareAtPrice: number | null;
  availableStock: number;
  targetProduct: PdpPackProduct;
};

type ProductExperienceProps = {
  product: PdpPackProduct;
  packVariants: PdpPackProduct[];
  relatedProducts: PdpRelatedProduct[];
  concernTags: string[];
  children?: React.ReactNode;
};

function buildPackOptions(
  current: PdpPackProduct,
  variants: PdpPackProduct[]
): PackOption[] {
  const byType = new Map<string, PdpPackProduct>();
  for (const item of variants) {
    if (!byType.has(item.packType)) {
      byType.set(item.packType, item);
    }
  }

  const singleSource = byType.get("single") || current;
  const twinProduct = byType.get("twin");
  const familyProduct = byType.get("family");

  const baseShortName = singleSource.name.split(/\s+/).slice(0, 2).join(" ");
  const fallbackImg = singleSource.images[0] || current.images[0] || "";

  const options: PackOption[] = [
    {
      key: `single-${singleSource._id}`,
      label:
        singleSource.units > 1 ? `${singleSource.units} Bottles` : "1 Bottle",
      collectionTitle: `${baseShortName} Single`,
      subtitle: `${singleSource.units || 1} ${
        (singleSource.units || 1) === 1 ? "bottle" : "bottles"
      } · ${singleSource.category || "Daily care"}`,
      bottles: Math.min(Math.max(singleSource.units || 1, 1), 3),
      packSizeForOrder: 1,
      hasCustomPackImage: false,
      packImage: fallbackImg,
      price: singleSource.price,
      compareAtPrice: singleSource.compareAtPrice,
      availableStock: singleSource.stock,
      targetProduct: singleSource,
    },
  ];

  // Admin-configured 2-bottle pack on this product takes priority; otherwise separate twin product if created in DB
  const adminPack2 = current.packOptions.find(
    (opt) => opt.packSize === 2 && opt.enabled
  );

  if (adminPack2) {
    options.push({
      key: `admin-pack-2-${current._id}`,
      label: adminPack2.label || "2 Bottles",
      collectionTitle: adminPack2.label || `${baseShortName} Duo`,
      subtitle: `2 bottles · ${current.category || "Value pack"}`,
      bottles: 2,
      packSizeForOrder: 2,
      hasCustomPackImage: Boolean(adminPack2.image),
      packImage: adminPack2.image || fallbackImg,
      price: adminPack2.price,
      compareAtPrice: null,
      availableStock: Math.floor(current.stock / 2),
      targetProduct: current,
    });
  } else if (twinProduct && twinProduct._id !== singleSource._id) {
    options.push({
      key: `twin-${twinProduct._id}`,
      label:
        twinProduct.units > 1 ? `${twinProduct.units} Bottles` : "2 Bottles",
      collectionTitle: twinProduct.name || `${baseShortName} Duo`,
      subtitle: `${twinProduct.units || 2} bottles · ${
        twinProduct.shortDescription || twinProduct.category || "Value pack"
      }`,
      bottles: 2,
      packSizeForOrder: 1,
      hasCustomPackImage: Boolean(twinProduct.images[0]),
      packImage: twinProduct.images[0] || fallbackImg,
      price: twinProduct.price,
      compareAtPrice: twinProduct.compareAtPrice,
      availableStock: twinProduct.stock,
      targetProduct: twinProduct,
    });
  }

  // Admin-configured 3-bottle pack on this product takes priority; otherwise separate family product if created in DB
  const adminPack3 = current.packOptions.find(
    (opt) => opt.packSize === 3 && opt.enabled
  );

  if (adminPack3) {
    options.push({
      key: `admin-pack-3-${current._id}`,
      label: adminPack3.label || "3 Bottles",
      collectionTitle: adminPack3.label || `${baseShortName} Trio`,
      subtitle: `3 bottles · ${current.category || "Family pack"}`,
      bottles: 3,
      packSizeForOrder: 3,
      hasCustomPackImage: Boolean(adminPack3.image),
      packImage: adminPack3.image || fallbackImg,
      price: adminPack3.price,
      compareAtPrice: null,
      availableStock: Math.floor(current.stock / 3),
      targetProduct: current,
    });
  } else if (familyProduct && familyProduct._id !== singleSource._id) {
    options.push({
      key: `family-${familyProduct._id}`,
      label:
        familyProduct.units > 1
          ? `${familyProduct.units} Bottles`
          : "3 Bottles",
      collectionTitle: familyProduct.name || `${baseShortName} Trio`,
      subtitle: `${familyProduct.units || 3} bottles · ${
        familyProduct.shortDescription ||
        familyProduct.category ||
        "Family pack"
      }`,
      bottles: 3,
      packSizeForOrder: 1,
      hasCustomPackImage: Boolean(familyProduct.images[0]),
      packImage: familyProduct.images[0] || fallbackImg,
      price: familyProduct.price,
      compareAtPrice: familyProduct.compareAtPrice,
      availableStock: familyProduct.stock,
      targetProduct: familyProduct,
    });
  }

  return options;
}

export default function ProductExperience({
  product,
  packVariants,
  relatedProducts,
  concernTags,
  children,
}: ProductExperienceProps) {
  const router = useRouter();
  const { addItem, items } = useCart();

  const packOptions = useMemo(
    () => buildPackOptions(product, packVariants),
    [product, packVariants]
  );

  const initialKey = useMemo(() => {
    const matching = packOptions.find(
      (opt) => opt.targetProduct._id === product._id && opt.packSizeForOrder === 1
    );
    return matching?.key || packOptions[0].key;
  }, [packOptions, product._id]);

  const [selectedPackKey, setSelectedPackKey] = useState(initialKey);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [showSticky, setShowSticky] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [addedFeedback, setAddedFeedback] = useState(false);

  const purchaseRef = useRef<HTMLDivElement | null>(null);
  const zoomDialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    trackViewContent({
      id: product._id,
      name: product.name,
      price: product.price,
    });
  }, [product._id, product.name, product.price]);
  const toastTimerRef = useRef<number | null>(null);

  const activeOption =
    packOptions.find((item) => item.key === selectedPackKey) || packOptions[0];
  const activePack = activeOption.targetProduct;

  const baseGalleryImages = (
    activePack.images.length > 0 ? activePack.images : product.images
  ).filter((img) => typeof img === "string" && img.trim() !== "");

  // If the selected pack has a custom uploaded pack image, show it first in the gallery
  const galleryImages = useMemo(() => {
    if (
      activeOption.hasCustomPackImage &&
      activeOption.packImage &&
      !baseGalleryImages.includes(activeOption.packImage)
    ) {
      return [activeOption.packImage, ...baseGalleryImages];
    }
    if (
      activeOption.hasCustomPackImage &&
      activeOption.packImage &&
      baseGalleryImages.includes(activeOption.packImage)
    ) {
      return [
        activeOption.packImage,
        ...baseGalleryImages.filter((img) => img !== activeOption.packImage),
      ];
    }
    return baseGalleryImages;
  }, [activeOption.hasCustomPackImage, activeOption.packImage, baseGalleryImages]);

  const safeImageIndex =
    galleryImages.length > 0
      ? Math.min(selectedImageIndex, galleryImages.length - 1)
      : 0;

  const activeImage = galleryImages[safeImageIndex] || "";
  const primaryImage = activeOption.packImage || galleryImages[0] || "";

  const inventory = {
    _id: activePack._id,
    name: activePack.name,
    slug: activePack.slug,
    price: activeOption.price,
    stock: activeOption.availableStock,
    stockUnits: activePack.stock,
    packSize: activeOption.packSizeForOrder,
  };
  const existingQuantity = items.find((item) => resolveCartKey(item) === resolveCartKey(inventory))?.quantity ?? 0;
  const remainingQuantity = getCartQuantityLimit(inventory, items) - existingQuantity;
  const outOfStock = remainingQuantity < 1;
  const unavailableLabel = activeOption.availableStock < 1 ? "Out of stock" : "Cart stock limit reached";
  const maxQty = Math.max(1, remainingQuantity);
  const selectedQuantity = Math.min(quantity, maxQty);

  const oldPrice =
    activeOption.compareAtPrice &&
    activeOption.compareAtPrice > activeOption.price
      ? activeOption.compareAtPrice
      : null;

  const discountPercent =
    oldPrice && oldPrice > 0
      ? Math.round(((oldPrice - activeOption.price) / oldPrice) * 100)
      : null;

  const heroIntro =
    product.shortDescription.trim() || product.description.trim();

  useEffect(() => {
    function handleScroll() {
      if (!purchaseRef.current) return;
      const rect = purchaseRef.current.getBoundingClientRect();
      setShowSticky(rect.bottom < 0);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  function showToast(msg: string) {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage("");
    }, 2500);
  }

  function selectPack(key: string) {
    setSelectedPackKey(key);
    setQuantity(1);
    setSelectedImageIndex(0);
  }

  function handleAddToCart(redirectToCheckout = false) {
    if (outOfStock) return;

    const itemName =
      activeOption.packSizeForOrder > 1
        ? `${activePack.name} (${activeOption.label})`
        : activePack.name;

    addItem({ ...inventory, name: itemName, image: primaryImage }, selectedQuantity);

    trackAddToCart({
      id: activePack._id,
      name: itemName,
      price: activeOption.price,
      quantity: selectedQuantity,
    });

    if (redirectToCheckout) {
      router.push("/checkout");
      return;
    }

    setAddedFeedback(true);
    showToast(`Added ${selectedQuantity} × ${itemName} to cart`);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  }

  function openZoom() {
    if (!activeImage) return;
    zoomDialogRef.current?.showModal();
  }

  const packGridClass =
    packOptions.length === 1
      ? `${styles.packs} ${styles.packsOne}`
      : packOptions.length === 2
        ? `${styles.packs} ${styles.packsTwo}`
        : styles.packs;

  const routineReels = product.howToUse.slice(0, 4);

  return (
    <>
      <section className={styles.heroSection} id="product">
        <div className={styles.wrap}>
          <div className={styles.hero}>
            {/* LEFT GALLERY */}
            <div
              className={`${styles.gallery} ${
                galleryImages.length <= 1 ? styles.gallerySingle : ""
              }`}
            >
              {galleryImages.length > 1 ? (
                <div className={styles.thumbs}>
                  {galleryImages.map((imgUrl, index) => (
                    <button
                      key={`${imgUrl}-${index}`}
                      type="button"
                      className={styles.thumb}
                      aria-label={`View ${product.name} image ${index + 1}`}
                      aria-pressed={index === safeImageIndex}
                      onClick={() => setSelectedImageIndex(index)}
                    >
                      <img
                        src={imgUrl}
                        alt={`${product.name} thumbnail ${index + 1}`}
                      />
                    </button>
                  ))}
                </div>
              ) : null}

              <div className={styles.mainphoto}>
                {activeImage ? (
                  <img
                    src={activeImage}
                    alt={
                      galleryImages.length > 1
                        ? `${product.name} — image ${safeImageIndex + 1}`
                        : product.name
                    }
                  />
                ) : (
                  <div className={styles.fallbackLogo}>
                    <strong>ON</strong>
                    <span>ORINOCA</span>
                  </div>
                )}

                {activePack.badge || product.badge ? (
                  <span className={styles.phototag}>
                    {activePack.badge || product.badge}
                  </span>
                ) : null}

                {activeImage ? (
                  <button
                    type="button"
                    className={styles.zoom}
                    onClick={openZoom}
                    aria-label="Enlarge selected image"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" />
                    </svg>
                  </button>
                ) : null}
              </div>

              <p className={styles.gallerycaption}>
                {activePack.name}
                {activeOption.packSizeForOrder > 1
                  ? ` · ${activeOption.label}`
                  : ""}
                {galleryImages.length > 1
                  ? ` · ${safeImageIndex + 1} / ${galleryImages.length}`
                  : activePack.category
                    ? ` · ${activePack.category}`
                    : ""}
              </p>
            </div>

            {/* RIGHT INFO */}
            <div className={styles.info}>
              <span className={styles.eyebrow}>
                Orinoca Natural / {product.category || "Skincare"}
              </span>

              <h1>{product.name}</h1>

              <div className={styles.metaLine}>
                <span>{product.category || "Botanical skincare"}</span>
                <i className={styles.dot} aria-hidden="true" />
                <a href="#reviews">Customer reviews · 12</a>
              </div>

              <div className={styles.priceRow}>
                <div className={styles.price}>
                  {formatPrice(activeOption.price * quantity)}
                </div>

                {oldPrice ? (
                  <span className={styles.oldPrice}>
                    {formatPrice(oldPrice * quantity)}
                  </span>
                ) : null}

                {discountPercent ? (
                  <span className={styles.saveBadge}>
                    Save {discountPercent}%
                  </span>
                ) : null}

                <span
                  className={`${styles.stock} ${
                    outOfStock
                      ? styles.stockOut
                      : activeOption.availableStock <= 5
                        ? styles.stockLow
                        : ""
                  }`}
                >
                  {outOfStock
                    ? unavailableLabel
                    : activeOption.availableStock <= 5
                      ? `Only ${activeOption.availableStock} left`
                      : "In stock"}
                </span>
              </div>

              {heroIntro ? <p className={styles.intro}>{heroIntro}</p> : null}

              {concernTags.length > 0 ? (
                <div className={styles.concerns}>
                  {concernTags.map((tag, idx) => (
                    <span key={idx}>{tag}</span>
                  ))}
                </div>
              ) : null}

              {packOptions.length > 1 ? (
                <>
                  <div className={styles.rule} />

                  <div className={styles.label}>
                    <span>Choose your pack</span>
                    <small>{activeOption.label} selected</small>
                  </div>

                  <div className={packGridClass}>
                    {packOptions.map((option) => {
                      const isSelected = option.key === activeOption.key;
                      const showMultiBottles =
                        !option.hasCustomPackImage && option.bottles > 1;

                      return (
                        <button
                          key={option.key}
                          type="button"
                          className={styles.pack}
                          aria-pressed={isSelected}
                          onClick={() => selectPack(option.key)}
                        >
                          <span className={styles.packmark} aria-hidden="true">
                            ✓
                          </span>

                          <div
                            className={`${styles.packArt} ${
                              showMultiBottles ? styles.packArtMulti : ""
                            }`}
                          >
                            {option.packImage ? (
                              showMultiBottles ? (
                                Array.from({ length: option.bottles }).map(
                                  (_, idx) => (
                                    <img
                                      key={idx}
                                      src={option.packImage}
                                      alt=""
                                      loading="lazy"
                                    />
                                  )
                                )
                              ) : (
                                <img
                                  src={option.packImage}
                                  alt={option.label}
                                  loading="lazy"
                                />
                              )
                            ) : (
                              <span className="text-xs font-semibold text-[#183b2b]">
                                ON
                              </span>
                            )}
                          </div>

                          <div className={styles.packCopy}>
                            <strong>{option.label}</strong>
                            <small>{formatPrice(option.price)}</small>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className={styles.rule} />
              )}

              <div className={styles.purchase} ref={purchaseRef} id="purchase">
                <div className={styles.qty}>
                  <button
                    type="button"
                    disabled={selectedQuantity <= 1 || outOfStock}
                    onClick={() =>
                      setQuantity((current) => Math.max(1, Math.min(current, maxQty) - 1))
                    }
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <output aria-live="polite">{selectedQuantity}</output>
                  <button
                    type="button"
                    disabled={selectedQuantity >= maxQty || outOfStock}
                    onClick={() =>
                      setQuantity((current) => Math.min(maxQty, current + 1))
                    }
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  className={styles.btn}
                  disabled={outOfStock}
                  onClick={() => handleAddToCart(false)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 8h16l1 13H3L4 8Z" />
                    <path d="M8 9V6a4 4 0 0 1 8 0v3" />
                  </svg>
                  {outOfStock
                    ? unavailableLabel
                    : addedFeedback
                      ? "Added to cart ✓"
                      : "Add to cart"}
                </button>
              </div>

              <button
                type="button"
                className={`${styles.btn} ${styles.btnOutline} ${styles.buy}`}
                disabled={outOfStock}
                onClick={() => handleAddToCart(true)}
              >
                {outOfStock ? unavailableLabel : "Buy now"}
              </button>

              <div className={styles.delivery}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M2 5h13v12H2zM15 9h4l3 4v4h-7" />
                  <circle cx="6" cy="18" r="2" fill="white" />
                  <circle cx="18" cy="18" r="2" fill="white" />
                </svg>
                <span>
                  Delivery across Pakistan · estimated 2–4 working days.
                  Shipping confirmed at checkout.
                </span>
              </div>

              <div className={styles.microtrust}>
                <div>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="2" y="5" width="20" height="14" rx="1" />
                    <circle cx="12" cy="12" r="3" />
                    <path d="M5 9h1m12 6h1" />
                  </svg>
                  Cash on delivery
                </div>
                <div>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m12 2 8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6l8-4Z" />
                    <path d="m8 12 3 3 5-6" />
                  </svg>
                  Order support
                </div>
                <div>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M20 4c-9 0-15 4-15 11a5 5 0 0 0 5 5c7 0 10-7 10-16Z" />
                    <path d="M4 21 15 10" />
                  </svg>
                  Botanical extracts
                </div>
              </div>

              {routineReels.length > 0 ? (
                <section
                  className={styles.routinepreview}
                  aria-label="Routine preview"
                >
                  <header>
                    <strong>Discover your daily ritual</strong>
                    <a href="#how-to-use">View all steps</a>
                  </header>
                  <div className={styles.reels}>
                    {routineReels.map((step, index) => {
                      const stepImg = step.image || primaryImage;
                      return (
                        <a
                          key={index}
                          className={styles.reel}
                          href={`#step-${index + 1}`}
                        >
                          {stepImg ? (
                            <img src={stepImg} alt="" loading="lazy" />
                          ) : (
                            <div className={styles.reelFallback} />
                          )}
                          <span>
                            STEP 0{index + 1}
                            <b>{step.title}</b>
                          </span>
                        </a>
                      );
                    })}
                  </div>
                </section>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {children}

      {/* ONE PRODUCT, YOUR CHOICE OF PACK (WHEN ADMIN ENABLED PACKS EXIST) */}
      {packOptions.length > 1 ? (
        <section
          className={`${styles.section} ${styles.packsection}`}
          id="collection"
        >
          <div className={styles.wrap}>
            <div className={styles.center}>
              <span className={styles.eyebrow}>Choose your routine</span>
              <h2>One formula, your choice of pack</h2>
              <p>
                Keep one for yourself or select extra bottles for your routine.
              </p>
            </div>

            <div className={styles.shopgrid}>
              {packOptions.map((option) => {
                const showSingleVisual =
                  option.hasCustomPackImage || option.bottles === 1;

                return (
                  <article key={option.key} className={styles.shopcard}>
                    <div
                      className={`${styles.shopvisual} ${
                        showSingleVisual ? styles.shopvisualSingle : ""
                      }`}
                    >
                      {option.packImage ? (
                        showSingleVisual ? (
                          <img
                            src={option.packImage}
                            alt={option.collectionTitle}
                            loading="lazy"
                          />
                        ) : (
                          Array.from({ length: option.bottles }).map(
                            (_, idx) => (
                              <img
                                key={idx}
                                src={option.packImage}
                                alt=""
                                loading="lazy"
                              />
                            )
                          )
                        )
                      ) : (
                        <span className="text-sm font-semibold text-[#183b2b]">
                          ORINOCA
                        </span>
                      )}
                    </div>

                    <div className={styles.copy}>
                      <h3>{option.collectionTitle}</h3>
                      <p>{option.subtitle}</p>
                      <strong>{formatPrice(option.price)}</strong>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnOutline}`}
                        onClick={() => {
                          selectPack(option.key);
                          purchaseRef.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "center",
                          });
                        }}
                      >
                        Select pack
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {/* OTHER STORE PRODUCTS IF AVAILABLE */}
      {relatedProducts.length > 0 ? (
        <section
          className={`${styles.section} ${
            packOptions.length <= 1 ? styles.packsection : ""
          }`}
        >
          <div className={styles.wrap}>
            <div className={styles.center}>
              <span className={styles.eyebrow}>Complete your ritual</span>
              <h2>You may also like</h2>
              <p>
                Explore more ORINOCA NATURAL skincare crafted for your daily
                routine.
              </p>
            </div>

            <div className={styles.shopgrid}>
              {relatedProducts.map((related) => {
                const relatedImage = related.images[0] || "";
                return (
                  <article key={related._id} className={styles.shopcard}>
                    <div
                      className={`${styles.shopvisual} ${styles.shopvisualSingle}`}
                    >
                      {relatedImage ? (
                        <img
                          src={relatedImage}
                          alt={related.name}
                          loading="lazy"
                        />
                      ) : (
                        <span className="text-sm font-semibold text-[#183b2b]">
                          ORINOCA
                        </span>
                      )}
                    </div>

                    <div className={styles.copy}>
                      <h3>{related.name}</h3>
                      <p>
                        {related.shortDescription ||
                          related.category ||
                          "Botanical skincare"}
                      </p>
                      <strong>{formatPrice(related.price)}</strong>
                      <Link
                        href={`/products/${related.slug}`}
                        className={`${styles.btn} ${styles.btnOutline}`}
                      >
                        View product
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {/* STICKY PURCHASE BAR */}
      <div
        className={`${styles.stickybuy} ${
          showSticky ? styles.stickybuyShow : ""
        }`}
        aria-hidden={!showSticky}
      >
        <div className={styles.stickyinner}>
          <div className={styles.stickyproduct}>
            {primaryImage ? (
              <img src={primaryImage} alt="" width={46} height={53} />
            ) : null}
            <div className="min-w-0">
              <strong>{activePack.name}</strong>
              <span>{formatPrice(activeOption.price * quantity)}</span>
            </div>
          </div>

          {packOptions.length > 1 ? (
            <select
              aria-label="Choose pack"
              value={activeOption.key}
              onChange={(event) => selectPack(event.target.value)}
            >
              {packOptions.map((option) => (
                <option key={option.key} value={option.key}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : null}

          <div className={styles.qty}>
            <button
              type="button"
              disabled={selectedQuantity <= 1 || outOfStock}
              onClick={() =>
                setQuantity((current) => Math.max(1, Math.min(current, maxQty) - 1))
              }
              aria-label="Decrease quantity"
            >
              −
            </button>
            <output>{selectedQuantity}</output>
            <button
              type="button"
              disabled={selectedQuantity >= maxQty || outOfStock}
              onClick={() =>
                setQuantity((current) => Math.min(maxQty, current + 1))
              }
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>

          <button
            type="button"
            className={styles.btn}
            disabled={outOfStock}
            onClick={() => handleAddToCart(false)}
          >
            {outOfStock
              ? unavailableLabel
              : addedFeedback
                ? "Added ✓"
                : "Add to cart"}
          </button>
        </div>
      </div>

      {/* TOAST */}
      <div
        className={`${styles.toast} ${toastMessage ? styles.toastShow : ""}`}
        role="status"
      >
        {toastMessage}
      </div>

      {/* IMAGE ZOOM MODAL */}
      <dialog
        ref={zoomDialogRef}
        className={styles.zoomDialog}
        onClick={(event) => {
          if (event.target === zoomDialogRef.current) {
            zoomDialogRef.current.close();
          }
        }}
      >
        <div className={styles.modalhead}>
          <h2>Product gallery</h2>
          <button
            type="button"
            className={styles.close}
            aria-label="Close"
            onClick={() => zoomDialogRef.current?.close()}
          >
            ×
          </button>
        </div>
        {activeImage ? (
          <img
            className={styles.zoomimg}
            src={activeImage}
            alt={product.name}
          />
        ) : null}
      </dialog>
    </>
  );
}
