"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "./home-hero-carousel.module.css";

type HomeHeroCarouselProps = {
  productHref: string;
  productName: string;
  fallbackImage?: string | null;
};

type HeroSlide = {
  image: string;
  alt: string;
  label: string;
  objectPosition: string;
  objectFit?: "cover" | "contain";
  background?: string;
};

const slides: HeroSlide[] = [
  {
    image: "/orinoca-hero-approved-right.webp",
    alt: "Orinoca Natural Botanea Serum bottle on sunlit travertine stone with botanical leaves",
    label: "THE BOTANEA FORMULA",
    objectPosition: "center center",
  },
  {
    image: "/orinoca-hero-slide-02-glow-duo.webp",
    alt: "Two women with radiant skin holding Orinoca Natural Botanea Serum",
    label: "VISIBLE RADIANCE",
    objectPosition: "center 20%",
  },
  {
    image: "/orinoca-hero-slide-03-benefits-banner.jpg",
    alt: "Science-backed Botanea Serum for healthier, radiant skin — 3 bottles with key benefits",
    label: "DERMATOLOGICALLY TESTED",
    objectPosition: "center center",
    objectFit: "contain",
    background: "#faf3f0",
  },
];

export default function HomeHeroCarousel({
  productHref,
  productName,
}: HomeHeroCarouselProps) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  const next = useCallback(() => {
    setActive((current) => (current + 1) % slides.length);
  }, []);

  const previous = useCallback(() => {
    setActive((current) => (current - 1 + slides.length) % slides.length);
  }, []);

  useEffect(() => {
    if (paused || slides.length <= 1) return;

    const timer = window.setInterval(next, 5500);
    return () => window.clearInterval(timer);
  }, [next, paused]);

  const ctaLabel = (() => {
    if (!productName) return "Shop Botanea Serum";
    const clean = productName.trim();
    if (/botanea/i.test(clean)) {
      return "Shop Botanea Serum";
    }
    if (clean.length <= 18) {
      return `Shop ${clean}`;
    }
    const words = clean.split(/\s+/).slice(0, 2).join(" ");
    return `Shop ${words || "Botanea Serum"}`;
  })();

  return (
    <section
      className={styles.hero}
      aria-label="Orinoca Natural featured skincare hero"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
    >
      <div className={styles.grid}>
        {/* Editorial Brand Copy */}
        <div className={styles.copyCol}>
          <div className={styles.copyInner}>
            <div className={styles.eyebrow}>
              <span className={styles.eyebrowLine} aria-hidden="true" />
              <span>ORINOCA NATURAL · BOTANICAL SKINCARE</span>
            </div>

            <h1 className={styles.headline}>
              Science-Backed{" "}
              <span className={styles.headlineBreak}>
                <em>Botanea</em> Serum
              </span>
            </h1>

            <p className={styles.description}>
              Enriched with 100% organic botanical extracts to deeply hydrate,
              brighten dull skin, and refine pores for a healthy everyday glow.
            </p>

            <div className={styles.actions}>
              <Link
                href={productHref}
                className={styles.primaryCta}
                aria-label={`Shop ${productName?.trim() || "Botanea Serum"}`}
              >
                <span>{ctaLabel}</span>
                <svg
                  className={styles.ctaIcon}
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path
                    d="M4 10h12m0 0-4.5-4.5M16 10l-4.5 4.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Link>

              <Link href="/shop" className={styles.secondaryCta}>
                Explore Collection
              </Link>
            </div>

            <ul className={styles.highlights} aria-label="Product highlights">
              <li>100% Organic Extracts</li>
              <li>Dermatologist Tested</li>
              <li>Cash on Delivery</li>
            </ul>
          </div>
        </div>

        {/* Clean Editorial Photography Stage */}
        <div className={styles.mediaCol}>
          <div className={styles.media}>
            {slides.map((slide, index) => (
              <div
                key={slide.image}
                className={`${styles.slide} ${
                  active === index ? styles.active : ""
                }`}
                aria-hidden={active !== index}
                style={
                  slide.background
                    ? { backgroundColor: slide.background }
                    : undefined
                }
              >
                <Image
                  src={slide.image}
                  alt={slide.alt}
                  fill
                  priority={index === 0}
                  quality={88}
                  sizes="(max-width: 900px) 100vw, 54vw"
                  className={styles.slideImage}
                  style={{
                    objectPosition: slide.objectPosition,
                    ...(slide.objectFit
                      ? { objectFit: slide.objectFit }
                      : {}),
                  }}
                />
              </div>
            ))}

            <div className={styles.mediaScrim} aria-hidden="true" />

            <div className={styles.mediaControls}>
              <span className={styles.slideLabel} aria-live="polite">
                0{active + 1} · {slides[active].label}
              </span>

              <div className={styles.navGroup}>
                <button
                  type="button"
                  onClick={previous}
                  aria-label="Previous hero image"
                  className={styles.arrow}
                >
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path
                      d="M12.5 15 7.5 10l5-5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>

                <div className={styles.dots}>
                  {slides.map((slide, index) => (
                    <button
                      key={slide.image}
                      type="button"
                      onClick={() => setActive(index)}
                      className={`${styles.dot} ${
                        active === index ? styles.dotActive : ""
                      }`}
                      aria-label={`Show slide ${index + 1}: ${slide.label}`}
                      aria-current={active === index ? "true" : undefined}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={next}
                  aria-label="Next hero image"
                  className={styles.arrow}
                >
                  <svg
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path
                      d="M7.5 5 12.5 10l-5 5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>
            </div>

            <div className={styles.progress} aria-hidden="true">
              <span className={paused ? styles.paused : ""} key={active} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
