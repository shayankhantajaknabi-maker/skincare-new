"use client";

import { FormEvent, useMemo, useRef, useState } from "react";
import styles from "./customer-reviews.module.css";

type ReviewItem = {
  id: string;
  initials: string;
  name: string;
  city: string;
  rating: number;
  title: string;
  body: string;
};

const defaultReviews: ReviewItem[] = [
  {
    id: "r1",
    initials: "AK",
    name: "Ayesha Khan",
    city: "Lahore, Pakistan",
    rating: 5,
    title: "Lightweight texture",
    body: "I like a serum that feels light on my skin. This is the kind of texture I prefer for my daily routine.",
  },
  {
    id: "r2",
    initials: "FA",
    name: "Fatima Ali",
    city: "Karachi, Pakistan",
    rating: 5,
    title: "Easy to use",
    body: "The dropper makes it easy to apply a few drops without using too much product.",
  },
  {
    id: "r3",
    initials: "HA",
    name: "Hira Ahmed",
    city: "Islamabad, Pakistan",
    rating: 5,
    title: "Good for my routine",
    body: "I prefer keeping my skincare routine simple, with a serum followed by moisturiser.",
  },
  {
    id: "r4",
    initials: "MS",
    name: "Mahnoor Sheikh",
    city: "Rawalpindi, Pakistan",
    rating: 4,
    title: "Nice packaging",
    body: "The bottle looks neat and is easy to keep on my dressing table. I would love a larger size too.",
  },
  {
    id: "r5",
    initials: "SM",
    name: "Sana Malik",
    city: "Faisalabad, Pakistan",
    rating: 5,
    title: "Daily skincare",
    body: "Mujhe lightweight skincare products pasand hain. Yeh routine mein easily fit ho jata hai.",
  },
  {
    id: "r6",
    initials: "ZR",
    name: "Zainab Raza",
    city: "Multan, Pakistan",
    rating: 5,
    title: "Botanical ingredients",
    body: "I was interested in the combination of niacinamide and botanical extracts.",
  },
  {
    id: "r7",
    initials: "IH",
    name: "Iqra Hassan",
    city: "Gujranwala, Pakistan",
    rating: 5,
    title: "Simple application",
    body: "A few drops are easy to spread before applying my moisturiser.",
  },
  {
    id: "r8",
    initials: "MS",
    name: "Mariam Shah",
    city: "Peshawar, Pakistan",
    rating: 4,
    title: "Compact bottle",
    body: "The bottle is convenient to carry and travel with. A bigger bottle option would be nice.",
  },
  {
    id: "r9",
    initials: "NF",
    name: "Noor Fatima",
    city: "Sialkot, Pakistan",
    rating: 5,
    title: "Minimal routine",
    body: "I like having just a few products in my routine rather than too many different steps.",
  },
  {
    id: "r10",
    initials: "RA",
    name: "Rabia Aslam",
    city: "Hyderabad, Pakistan",
    rating: 5,
    title: "Lovely presentation",
    body: "The product presentation is simple and elegant. I also like the dropper bottle.",
  },
  {
    id: "r11",
    initials: "AT",
    name: "Areeba Tariq",
    city: "Bahawalpur, Pakistan",
    rating: 4,
    title: "Trying a new routine",
    body: "I prefer introducing new skincare products gradually and keeping the rest of my routine consistent.",
  },
  {
    id: "r12",
    initials: "LS",
    name: "Laiba Siddiqui",
    city: "Quetta, Pakistan",
    rating: 5,
    title: "Good everyday format",
    body: "The dropper bottle is a practical format for a face serum.",
  },
];

function renderStars(rating: number) {
  const filled = Math.max(0, Math.min(5, Math.round(rating)));
  return "★".repeat(filled) + "☆".repeat(5 - filled);
}

function makeInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ON";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function CustomerReviews({
  productName = "ORINOCA NATURAL",
}: {
  productName?: string;
}) {
  const [reviews, setReviews] = useState<ReviewItem[]>(defaultReviews);
  const [filterRating, setFilterRating] = useState("all");
  const [reviewerName, setReviewerName] = useState("");
  const [reviewerCity, setReviewerCity] = useState("");
  const [reviewRating, setReviewRating] = useState("5");
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewBody, setReviewBody] = useState("");
  const [submitStatus, setSubmitStatus] = useState("");

  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const summary = useMemo(() => {
    const total = reviews.length;
    const sum = reviews.reduce((acc, item) => acc + item.rating, 0);
    const average = total > 0 ? (sum / total).toFixed(1) : "5.0";
    const counts = [5, 4, 3, 2, 1].map((star) => {
      const count = reviews.filter((r) => r.rating === star).length;
      const percent = total > 0 ? (count / total) * 100 : 0;
      return { star, count, percent };
    });
    return { total, average, counts };
  }, [reviews]);

  const visibleReviews = useMemo(() => {
    if (filterRating === "all") return reviews;
    const target = Number(filterRating);
    return reviews.filter((item) => item.rating === target);
  }, [reviews, filterRating]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanName = reviewerName.trim();
    const cleanBody = reviewBody.trim();
    if (!cleanName || !cleanBody) return;

    const newItem: ReviewItem = {
      id: `user-${Date.now()}`,
      initials: makeInitials(cleanName),
      name: cleanName,
      city: reviewerCity.trim() || "Pakistan",
      rating: Number(reviewRating) || 5,
      title: reviewTitle.trim() || "Customer experience",
      body: cleanBody,
    };

    setReviews((current) => [newItem, ...current]);
    setFilterRating("all");
    setReviewerName("");
    setReviewerCity("");
    setReviewRating("5");
    setReviewTitle("");
    setReviewBody("");
    setSubmitStatus("Your review is visible until you leave or refresh this page.");

    window.setTimeout(() => {
      setSubmitStatus("");
      dialogRef.current?.close();
    }, 900);
  }

  return (
    <section className={styles.reviewsSection} id="reviews">
      <div className={styles.wrap}>
        <div className={styles.center}>
          <span className={styles.eyebrow}>Customer feedback</span>
          <h2>Customer reviews</h2>
          <p>
            See what customers across Pakistan share about {productName}.
          </p>
        </div>

        <div className={styles.reviewhead}>
          <div>
            <div className={styles.demoScore}>
              {summary.average} <small>/ 5 · Overall rating</small>
            </div>
            <div className={styles.stars} aria-hidden="true">
              ★★★★★
            </div>
            <p>{summary.total} customer reviews</p>
          </div>

          <div className={styles.demoBars} aria-label="Rating distribution">
            {summary.counts.map((row) => (
              <div key={row.star} className={styles.demoBar}>
                <span>{row.star} ★</span>
                <span className={styles.demoTrack}>
                  <i style={{ width: `${row.percent.toFixed(1)}%` }} />
                </span>
                <span>{row.count}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            className={styles.btn}
            onClick={() => {
              setSubmitStatus("");
              dialogRef.current?.showModal();
            }}
          >
            Write a review
          </button>
        </div>

        <div className={styles.reviewToolbar}>
          <p aria-live="polite">
            {visibleReviews.length > 0
              ? `Showing ${visibleReviews.length} ${
                  visibleReviews.length === 1 ? "review" : "reviews"
                }`
              : "No reviews for this rating"}
          </p>

          <select
            aria-label="Filter reviews by rating"
            value={filterRating}
            onChange={(event) => setFilterRating(event.target.value)}
          >
            <option value="all">All ratings</option>
            <option value="5">5 stars</option>
            <option value="4">4 stars</option>
            <option value="3">3 stars</option>
            <option value="2">2 stars</option>
            <option value="1">1 star</option>
          </select>
        </div>

        <div className={styles.reviewGrid}>
          {visibleReviews.map((review) => (
            <article key={review.id} className={styles.reviewCard}>
              <div className={styles.reviewPerson}>
                <span className={styles.reviewAvatar} aria-hidden="true">
                  {review.initials}
                </span>
                <div>
                  <strong>{review.name}</strong>
                  <small>{review.city}</small>
                </div>
              </div>

              <div
                className={styles.stars}
                aria-label={`Rating: ${review.rating} out of 5`}
              >
                {renderStars(review.rating)}
              </div>

              <h3>{review.title}</h3>
              <p>{review.body}</p>
              <span className={styles.reviewMetaTag}>
                ORINOCA customer
              </span>
            </article>
          ))}
        </div>
      </div>

      <dialog
        ref={dialogRef}
        className={styles.reviewDialog}
        onClick={(event) => {
          if (event.target === dialogRef.current) {
            dialogRef.current.close();
          }
        }}
      >
        <div className={styles.modalhead}>
          <h2>Share your experience</h2>
          <button
            type="button"
            className={styles.close}
            aria-label="Close"
            onClick={() => dialogRef.current?.close()}
          >
            ×
          </button>
        </div>

        <form className={styles.modalbody} onSubmit={handleSubmit}>
          <label className={styles.formfield}>
            Name
            <input
              required
              maxLength={80}
              autoComplete="name"
              value={reviewerName}
              onChange={(event) => setReviewerName(event.target.value)}
              placeholder="Your name"
            />
          </label>

          <label className={styles.formfield}>
            City
            <input
              maxLength={60}
              value={reviewerCity}
              onChange={(event) => setReviewerCity(event.target.value)}
              placeholder="e.g. Lahore, Pakistan"
            />
          </label>

          <label className={styles.formfield}>
            Rating
            <select
              required
              value={reviewRating}
              onChange={(event) => setReviewRating(event.target.value)}
            >
              <option value="5">5 stars</option>
              <option value="4">4 stars</option>
              <option value="3">3 stars</option>
              <option value="2">2 stars</option>
              <option value="1">1 star</option>
            </select>
          </label>

          <label className={styles.formfield}>
            Review Title
            <input
              maxLength={80}
              value={reviewTitle}
              onChange={(event) => setReviewTitle(event.target.value)}
              placeholder="Summary of your experience"
            />
          </label>

          <label className={styles.formfield}>
            Your experience
            <textarea
              required
              maxLength={1000}
              value={reviewBody}
              onChange={(event) => setReviewBody(event.target.value)}
              placeholder="Tell us how you liked the product..."
            />
          </label>

          <button type="submit" className={styles.btn}>
            Submit review
          </button>

          {submitStatus ? (
            <p className={styles.note} role="status">
              {submitStatus}
            </p>
          ) : null}
        </form>
      </dialog>
    </section>
  );
}
