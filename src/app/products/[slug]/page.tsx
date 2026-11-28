import Link from "next/link";
import { notFound } from "next/navigation";
import { connectToDatabase } from "@/lib/mongodb";
import { Product } from "@/models/Product";
import { formatPrice } from "@/lib/format-price";
import StoreFooter from "../../store-footer";
import StoreHeader from "../../store-header";
import ProductExperience, {
  type PdpPackProduct,
  type PdpRelatedProduct,
} from "./product-experience";
import ProductReviews from "./product-reviews";
import styles from "./product-page.module.css";

export const dynamic = "force-dynamic";

type StoreProduct = {
  _id: unknown;
  name: string;
  slug: string;
  category?: string;
  shortDescription?: string;
  description?: string;
  benefits?: string[];
  ingredients?: {
    name: string;
    description: string;
    image?: string;
  }[];
  howToUse?: {
    title: string;
    description: string;
    image?: string;
  }[];
  story?: string;
  beforeAfter?: {
    beforeImage: string;
    afterImage: string;
    description: string;
  };
  price: number;
  compareAtPrice?: number | null;
  images?: string[];
  stock: number;
  packType?: "single" | "twin" | "family";
  units?: number;
  packOptions?: {
    packSize: 2 | 3;
    enabled: boolean;
    label?: string;
    price: number;
    image?: string;
  }[];
  badge?: string;
};

const defaultBenefitPillars = [
  {
    title: "Daily hydration",
    description: "Helps skin feel soft and moisturised.",
  },
  {
    title: "Natural radiance",
    description: "Supports a fresher-looking complexion.",
  },
  {
    title: "Botanical care",
    description: "With carefully selected plant extracts.",
  },
  {
    title: "Lightweight texture",
    description: "Made to fit into everyday routines.",
  },
];

function toPackProduct(raw: StoreProduct): PdpPackProduct {
  return {
    _id: String(raw._id),
    name: raw.name || "",
    slug: raw.slug || "",
    category: raw.category || "Skincare",
    shortDescription: raw.shortDescription || "",
    description: raw.description || "",
    price: Number(raw.price || 0),
    compareAtPrice:
      raw.compareAtPrice !== null && raw.compareAtPrice !== undefined
        ? Number(raw.compareAtPrice)
        : null,
    stock: Number(raw.stock || 0),
    images: Array.isArray(raw.images)
      ? raw.images.filter(
          (img): img is string => typeof img === "string" && img.trim() !== ""
        )
      : [],
    badge: raw.badge || "",
    packType: raw.packType || "single",
    units: Number(raw.units || 1),
    packOptions: Array.isArray(raw.packOptions)
      ? raw.packOptions
          .filter(
            (opt) =>
              opt &&
              opt.enabled &&
              (opt.packSize === 2 || opt.packSize === 3)
          )
          .map((opt) => ({
            packSize: opt.packSize,
            enabled: Boolean(opt.enabled),
            label: opt.label?.trim() || `${opt.packSize} Bottles`,
            price: Number(opt.price || 0),
            image: opt.image?.trim() || "",
          }))
      : [],
    benefits: Array.isArray(raw.benefits)
      ? raw.benefits.filter(
          (b): b is string => typeof b === "string" && b.trim() !== ""
        )
      : [],
    howToUse: Array.isArray(raw.howToUse)
      ? raw.howToUse
          .filter((step) => step && (step.title || step.description))
          .map((step) => ({
            title: step.title || "",
            description: step.description || "",
            image: step.image || "",
          }))
      : [],
  };
}

function resolvePackVariants(
  current: PdpPackProduct,
  candidates: StoreProduct[]
): PdpPackProduct[] {
  const normalizedNameWords = current.name
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(
      (w) =>
        w.length >= 3 &&
        ![
          "pack",
          "twin",
          "family",
          "single",
          "serum",
          "face",
          "skin",
          "care",
          "orinoca",
          "natural",
        ].includes(w)
    );

  const primaryKeyword = normalizedNameWords[0] || "";

  const mapped = candidates.map(toPackProduct);
  const byPackType = new Map<string, PdpPackProduct>();
  byPackType.set(current.packType, current);

  for (const candidate of mapped) {
    if (candidate._id === current._id) continue;
    const matchesKeyword =
      !primaryKeyword ||
      candidate.name.toLowerCase().includes(primaryKeyword) ||
      candidate.slug.toLowerCase().includes(primaryKeyword);

    if (!matchesKeyword) continue;

    if (!byPackType.has(candidate.packType)) {
      byPackType.set(candidate.packType, candidate);
    }
  }

  return Array.from(byPackType.values()).sort((a, b) => {
    const order = { single: 1, twin: 2, family: 3 };
    const unitDiff = a.units - b.units;
    if (unitDiff !== 0) return unitDiff;
    return order[a.packType] - order[b.packType];
  });
}

function splitSingleBenefitText(sentence: string) {
  const colonIdx = sentence.indexOf(":");
  if (colonIdx > 0 && colonIdx <= 36) {
    return {
      title: sentence.slice(0, colonIdx).trim(),
      description: sentence.slice(colonIdx + 1).trim() || sentence,
    };
  }

  // Handle patterns like "Deep Hydration Helps deeply moisturize..."
  const words = sentence.trim().split(/\s+/);
  if (words.length >= 4) {
    return {
      title: words.slice(0, 2).join(" "),
      description: words.slice(2).join(" "),
    };
  }

  return {
    title: words.slice(0, 3).join(" "),
    description: sentence,
  };
}

function parseBenefitItems(benefits: string[]) {
  const cleaned = benefits
    .map((b) => b.trim())
    .filter(Boolean);

  if (cleaned.length === 0) {
    return defaultBenefitPillars;
  }

  let items: { title: string; description: string }[] = [];

  if (cleaned.length === 1) {
    const sentences = cleaned[0]
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (sentences.length >= 2) {
      items = sentences.slice(0, 4).map(splitSingleBenefitText);
    } else {
      items = [splitSingleBenefitText(cleaned[0])];
    }
  } else {
    items = cleaned.slice(0, 4).map(splitSingleBenefitText);
  }

  while (items.length < 4) {
    items.push(defaultBenefitPillars[items.length]);
  }

  return items.slice(0, 4);
}

function BenefitIcon({ index }: { index: number }) {
  const kind = index % 4;
  if (kind === 0) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13Z" />
        <path d="M9 15c0 2 1 3 3 3" />
      </svg>
    );
  }
  if (kind === 1) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z" />
      </svg>
    );
  }
  if (kind === 2) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 4c-9 0-15 4-15 11a5 5 0 0 0 5 5c7 0 10-7 10-16Z" />
        <path d="M4 21 15 10" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2" />
    </svg>
  );
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  await connectToDatabase();

  const rawProduct = await Product.findOne({
    slug,
    isActive: true,
  }).lean();

  if (!rawProduct) {
    notFound();
  }

  const productData = rawProduct as unknown as StoreProduct;
  const currentProduct = toPackProduct(productData);

  const rawSameCategory = await Product.find({
    isActive: true,
    ...(currentProduct.category ? { category: currentProduct.category } : {}),
  })
    .sort({ units: 1, price: 1 })
    .lean();

  const packVariants = resolvePackVariants(
    currentProduct,
    rawSameCategory as unknown as StoreProduct[]
  );

  const excludeIds = packVariants.map((p) => p._id);

  const rawRelated = await Product.find({
    isActive: true,
    _id: { $nin: excludeIds },
  })
    .sort({ featured: -1, createdAt: -1 })
    .limit(3)
    .lean();

  const relatedProducts: PdpRelatedProduct[] = (
    rawRelated as unknown as StoreProduct[]
  ).map((item) => ({
    _id: String(item._id),
    name: item.name || "",
    slug: item.slug || "",
    category: item.category || "Skincare",
    shortDescription: item.shortDescription || "",
    price: Number(item.price || 0),
    images: Array.isArray(item.images)
      ? item.images.filter(
          (img): img is string => typeof img === "string" && img.trim() !== ""
        )
      : [],
  }));

  const fullDescription =
    currentProduct.description.trim() || currentProduct.shortDescription.trim();

  const ingredients = Array.isArray(productData.ingredients)
    ? productData.ingredients.filter(
        (item) => item && (item.name || item.description)
      )
    : [];

  const howToUse = currentProduct.howToUse;
  const benefits = currentProduct.benefits;

  const benefitBarItems = parseBenefitItems(benefits);
  const concernTags = benefitBarItems.map((item) => item.title);

  const dynamicFaqs = [
    {
      question: `What is ${currentProduct.name} used for?`,
      answer:
        fullDescription ||
        `${currentProduct.name} is designed for everyday skincare to help nourish, hydrate, and support a healthy-looking glow.`,
    },
    ...(ingredients.length > 0
      ? [
          {
            question: `What are the key ingredients in ${currentProduct.name}?`,
            answer: `Key featured ingredients include ${ingredients
              .map((item) => item.name)
              .filter(Boolean)
              .join(
                ", "
              )}. Check the product packaging for the complete ingredient list.`,
          },
        ]
      : []),
    ...(howToUse.length > 0
      ? [
          {
            question: `How should I use ${currentProduct.name}?`,
            answer: howToUse
              .map(
                (step, idx) =>
                  `${idx + 1}. ${step.title}${
                    step.description ? `: ${step.description}` : ""
                  }`
              )
              .join(" "),
          },
        ]
      : []),
    {
      question: `What is the price of ${currentProduct.name} in Pakistan?`,
      answer: `The current listed price for ${currentProduct.name} is ${formatPrice(
        currentProduct.price
      )}. Any applicable offers or delivery charges are confirmed at checkout.`,
    },
    {
      question: "Do you offer Cash on Delivery across Pakistan?",
      answer:
        "Yes, ORINOCA NATURAL offers Cash on Delivery nationwide across Pakistan, with typical delivery within 2–4 working days.",
    },
  ];

  const primaryStoryImage = currentProduct.images[0] || "";

  return (
    <div className="nm-store">
      <StoreHeader />

      <main className={styles.pdpScope}>
        {/* BREADCRUMB */}
        <div className={styles.crumb}>
          <nav className={styles.wrap} aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">›</span>
            <Link href="/shop">{currentProduct.category || "Shop"}</Link>
            <span aria-hidden="true">›</span>
            {currentProduct.name}
          </nav>
        </div>

        {/* HERO + MIDDLE SECTIONS + COLLECTION PACKS */}
        <ProductExperience
          product={currentProduct}
          packVariants={packVariants}
          relatedProducts={relatedProducts}
          concernTags={concernTags}
        >
          {/* GREEN BENEFIT BAR */}
          <section className={styles.benefitbar} id="benefits">
            <div className={`${styles.wrap} ${styles.benefits}`}>
              {benefitBarItems.map((item, index) => (
                <div key={index} className={styles.benefit}>
                  <BenefitIcon index={index} />
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* DETAILS ACCORDION + FORMULA HIGHLIGHTS */}
          <section className={styles.section} id="details">
            <div className={`${styles.wrap} ${styles.detailgrid}`}>
              <div className={styles.detailside}>
                <span className={styles.eyebrow}>Know your skincare</span>
                <h2>About {currentProduct.name}</h2>

                <div className={styles.accordion}>
                  <details open>
                    <summary>Product details</summary>
                    <div className={styles.answer}>
                      <p>
                        {fullDescription ||
                          `${currentProduct.name} by ORINOCA NATURAL is crafted with botanical care to fit seamlessly into your daily skincare routine.`}
                      </p>
                    </div>
                  </details>

                  {benefits.length > 0 ? (
                    <details>
                      <summary>Benefits &amp; skin concerns</summary>
                      <div className={styles.answer}>
                        <ul>
                          {benefitBarItems.map((item, idx) => (
                            <li key={idx}>
                              <strong>{item.title}:</strong> {item.description}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </details>
                  ) : null}

                  {ingredients.length > 0 ? (
                    <details>
                      <summary>Key ingredients</summary>
                      <div className={styles.answer}>
                        <p>
                          {ingredients
                            .map((item) => item.name)
                            .filter(Boolean)
                            .join(", ")}
                          . Refer to packaging for full ingredient details.
                        </p>
                        <a href="#ingredients">
                          Explore the key ingredients ↓
                        </a>
                      </div>
                    </details>
                  ) : null}

                  {howToUse.length > 0 ? (
                    <details>
                      <summary>Usage directions &amp; precautions</summary>
                      <div className={styles.answer}>
                        <ul>
                          {howToUse.map((step, idx) => (
                            <li key={idx}>
                              <strong>{step.title}</strong>
                              {step.description ? ` — ${step.description}` : ""}
                            </li>
                          ))}
                        </ul>
                        <p>
                          Patch test before first use. For external use only.
                          Avoid contact with eyes or broken skin.
                        </p>
                      </div>
                    </details>
                  ) : null}

                  <details>
                    <summary>Delivery &amp; returns</summary>
                    <div className={styles.answer}>
                      <p>
                        Cash on Delivery is available across Pakistan with
                        estimated delivery in 2–4 working days. Shipping charges
                        or promotional discounts are confirmed at checkout.
                      </p>
                      <Link href="/shipping-returns">
                        Read shipping &amp; returns policy ↗
                      </Link>
                    </div>
                  </details>
                </div>
              </div>

              <div className={styles.highlight}>
                <span className={styles.eyebrow}>At a glance</span>
                <h2>Formula highlights</h2>

                <div className={styles.highlightbox}>
                  <div>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13Z" />
                      <path d="M9 15c0 2 1 3 3 3" />
                    </svg>
                    <strong>{currentProduct.category || "Skincare"}</strong>
                    <small>Daily botanical care</small>
                  </div>

                  <div>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M20 4c-9 0-15 4-15 11a5 5 0 0 0 5 5c7 0 10-7 10-16Z" />
                      <path d="M4 21 15 10" />
                    </svg>
                    <strong>Botanical extracts</strong>
                    <small>Plant-inspired formula</small>
                  </div>

                  <div>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z" />
                    </svg>
                    <strong>
                      {ingredients[0]?.name || "Clean formulation"}
                    </strong>
                    <small>Targeted skin support</small>
                  </div>

                  <div>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="m12 2 8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6l8-4Z" />
                      <path d="m8 12 3 3 5-6" />
                    </svg>
                    <strong>Laboratory tested</strong>
                    <small>Registered in Pakistan</small>
                  </div>
                </div>

                <p className={styles.note}>
                  Individual experiences vary. This product is cosmetic
                  skincare designed for daily routine support.
                </p>
              </div>
            </div>
          </section>

          {/* INGREDIENTS */}
          {ingredients.length > 0 ? (
            <section className={styles.section} id="ingredients">
              <div className={styles.wrap}>
                <div className={styles.center}>
                  <span className={styles.eyebrow}>Inside the bottle</span>
                  <h2>Nature meets skincare science</h2>
                  <p>
                    Featured ingredients selected to complement your daily
                    skincare ritual.
                  </p>
                </div>

                <div className={styles.ingredientgrid}>
                  {ingredients.map((item, index) => (
                    <article key={index} className={styles.ingredient}>
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          loading="lazy"
                        />
                      ) : null}

                      <div className={styles.copy}>
                        <small>
                          FEATURED INGREDIENT{" "}
                          {String(index + 1).padStart(2, "0")}
                        </small>
                        <h3>{item.name}</h3>
                        <p>{item.description}</p>
                      </div>
                    </article>
                  ))}
                </div>

                <p className={styles.note}>
                  Featured ingredients only; check the product label for the
                  complete formula.
                </p>
              </div>
            </section>
          ) : null}

          {/* HOW TO USE / DAILY RITUAL */}
          {howToUse.length > 0 ? (
            <section
              className={`${styles.section} ${styles.ritual}`}
              id="how-to-use"
            >
              <div className={styles.wrap}>
                <div className={styles.center}>
                  <span className={styles.eyebrow}>Your everyday ritual</span>
                  <h2>Four simple steps to care for your skin</h2>
                  <p>
                    A straightforward routine that makes it easy to include{" "}
                    {currentProduct.name} in your daily skincare.
                  </p>
                </div>

                <div className={styles.stepgrid}>
                  {howToUse.map((step, index) => (
                    <article
                      key={index}
                      className={styles.step}
                      id={`step-${index + 1}`}
                    >
                      {step.image ? (
                        <img
                          src={step.image}
                          alt={step.title}
                          loading="lazy"
                        />
                      ) : null}
                      <span className={styles.num}>
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className={styles.copy}>
                        <h3>{step.title}</h3>
                        <p>{step.description}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>
          ) : null}

          {/* BEFORE & AFTER RESULTS */}
          {productData.beforeAfter?.beforeImage &&
          productData.beforeAfter?.afterImage ? (
            <section className={styles.section} id="results">
              <div className={styles.wrap}>
                <div className={styles.center}>
                  <span className={styles.eyebrow}>Visible results</span>
                  <h2>Consistent care, naturally radiant skin</h2>
                  <p>
                    {productData.beforeAfter.description ||
                      "Real progress achieved through a dedicated daily botanical skincare routine."}
                  </p>
                </div>

                <div className={styles.resultsGrid}>
                  <article className={styles.resultCard}>
                    <div className={styles.resultVisual}>
                      <span className={styles.resultTag}>Before</span>
                      <img
                        src={productData.beforeAfter.beforeImage}
                        alt="Before starting routine"
                        loading="lazy"
                      />
                    </div>
                    <div className={styles.resultBody}>
                      <h3>Before starting routine</h3>
                      <p>
                        Dryness, dullness, and uneven-looking texture before
                        introducing consistent botanical care.
                      </p>
                    </div>
                  </article>

                  <article className={styles.resultCard}>
                    <div className={styles.resultVisual}>
                      <span
                        className={`${styles.resultTag} ${styles.resultTagAfter}`}
                      >
                        After
                      </span>
                      <img
                        src={productData.beforeAfter.afterImage}
                        alt="Visible improvement after routine"
                        loading="lazy"
                      />
                    </div>
                    <div className={styles.resultBody}>
                      <h3>Visible improvement</h3>
                      <p>
                        {productData.beforeAfter.description ||
                          "Smoother, hydrated, and healthier-looking radiance with regular daily use."}
                      </p>
                    </div>
                  </article>
                </div>
              </div>
            </section>
          ) : null}

          {/* CUSTOMER REVIEWS (12 REVIEWS + RATING DISTRIBUTION + MODAL) */}
          <ProductReviews productName={currentProduct.name} />
        </ProductExperience>

        {/* FAQ */}
        <section className={styles.section} id="faq">
          <div className={`${styles.wrap} ${styles.faqwrap}`}>
            <div className={styles.center}>
              <span className={styles.eyebrow}>Good to know</span>
              <h2>Frequently asked questions</h2>
            </div>

            {dynamicFaqs.map((faq, index) => (
              <details key={index}>
                <summary>{faq.question}</summary>
                <div className={styles.answer}>{faq.answer}</div>
              </details>
            ))}
          </div>
        </section>

        {/* OUR STORY */}
        {productData.story ? (
          <section className={styles.section} id="our-story">
            <div className={`${styles.wrap} ${styles.story}`}>
              {primaryStoryImage ? (
                <img
                  className={styles.storyimg}
                  src={primaryStoryImage}
                  alt={currentProduct.name}
                  loading="lazy"
                />
              ) : null}

              <div>
                <span className={styles.eyebrow}>The Orinoca philosophy</span>
                <h2>Inspired by nature. Made for everyday care.</h2>
                <p>{productData.story}</p>
                <Link
                  className={`${styles.btn} ${styles.btnOutline}`}
                  href="/shop"
                >
                  Explore our collection
                </Link>
              </div>
            </div>
          </section>
        ) : null}
      </main>

      <StoreFooter
        ctaTitle="Ready to start your skincare ritual?"
        ctaDescription="Explore ORINOCA NATURAL products and find the right addition to your routine."
        ctaButtonText="Shop Now"
        ctaHref="/shop"
      />
    </div>
  );
}
