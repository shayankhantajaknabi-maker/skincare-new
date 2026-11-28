
import Link from "next/link";

const concerns = [
  {
    title: "Acne Marks",
    description: "A thoughtful routine for skin with visible marks.",
    image: "/acne-marks.webp",
  },
  {
    title: "Uneven Skin Tone",
    description: "Care for a more balanced-looking complexion.",
    image: "/uneven-tone.webp",
  },
  {
    title: "Dry Skin",
    description: "Bring hydration into your daily skincare ritual.",
    image: "/skin-dryness.webp",
  },
  {
    title: "Fine Lines",
    description: "Gentle daily care for mature-looking skin.",
    image: "/fine-lines-wrinkles.webp",
  },
];

export default function SkinConcerns() {
  return (
    <section className="onx-concerns">
      <div className="onx-concerns-inner">

        <div className="onx-concerns-heading">
          <span>DISCOVER YOUR SKINCARE NEEDS</span>
          <h2>Shop By Skin Concerns</h2>
          <p>
            Every skin journey is different. Discover
            a thoughtful approach to everyday skincare
            with ORINOCA NATURAL.
          </p>
        </div>

        <div className="onx-concerns-grid">
          {concerns.map((item) => (
            <Link
              href="/shop"
              className="onx-concern-card"
              key={item.title}
            >
              <div className="onx-concern-image">
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                />
                <div className="onx-concern-overlay" />
                <span className="onx-concern-arrow">↗</span>
              </div>

              <div className="onx-concern-info">
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <span className="onx-concern-link">
                  DISCOVER MORE →
                </span>
              </div>
            </Link>
          ))}
        </div>

      </div>
    </section>
  );
}
