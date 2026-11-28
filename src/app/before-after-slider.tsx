
"use client";

import { useState } from "react";

export default function BeforeAfterSlider() {
  const [position, setPosition] = useState(50);

  return (
    <section className="onx-before-after">
      <div className="onx-ba-container">

        <div className="onx-ba-image">
          <img
            src="/orinoca-after.png"
            alt="After skincare appearance"
            className="onx-ba-after"
          />

          <div
            className="onx-ba-before-wrap"
            style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          >
            <img
              src="/orinoca-before.png"
              alt="Before skincare appearance"
              className="onx-ba-before"
            />
          </div>

          <span className="onx-ba-label onx-ba-label-before">
            Before
          </span>

          <span className="onx-ba-label onx-ba-label-after">
            After
          </span>

          <div
            className="onx-ba-divider"
            style={{ left: `${position}%` }}
          >
            <span>↔</span>
          </div>

          <input
            type="range"
            min="0"
            max="100"
            value={position}
            onChange={(e) => setPosition(Number(e.target.value))}
            className="onx-ba-range"
            aria-label="Compare before and after"
          />
        </div>

        <div className="onx-ba-content">
          <span className="onx-ba-eyebrow">
            YOUR SKINCARE JOURNEY
          </span>

          <h2>
            Nature's Care.
            <br />
            Your Skin's Natural Glow.
          </h2>

          <p>
            Discover the botanical power of ORINOCA NATURAL
            Botanea Serum. Designed to nourish your skin,
            support hydration and help maintain a naturally
            radiant-looking complexion.
          </p>

          <a href="/shop" className="onx-ba-button">
            Shop Botanea Serum →
          </a>
        </div>

      </div>
    </section>
  );
}
