import Link from "next/link";
import { connectToDatabase } from "@/lib/mongodb";
import { Product } from "@/models/Product";
import StoreFooter from "../store-footer";
import StoreHeader from "../store-header";
import StoreFilters from "./store-filters";
import styles from "./shop.module.css";
import { formatPrice } from "@/lib/format-price";

export const dynamic = "force-dynamic";

type StoreProduct = {
  _id: unknown;
  name: string;
  slug: string;
  category?: string;
  shortDescription?: string;
  price: number;
  compareAtPrice?: number | null;
  stock?: number;
  images?: string[];
  featured?: boolean;
  badge?: string;
  createdAt?: Date | string;
};

type ShopSearchParams = {
  availability?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: string;
};

function normalizeCategory(value?: string) {
  return value?.trim() || "General";
}

function createCategorySlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function filterAvailability(
  products: StoreProduct[],
  availability: string
) {
  if (availability === "in-stock") {
    return products.filter(
      (product) =>
        Number(product.stock || 0) > 0
    );
  }

  if (availability === "out-of-stock") {
    return products.filter(
      (product) =>
        Number(product.stock || 0) <= 0
    );
  }

  return products;
}

function filterPriceRange(
  products: StoreProduct[],
  minPrice: string,
  maxPrice: string
) {
  const parsedMin =
    minPrice.trim() !== ""
      ? Number(minPrice)
      : null;

  const parsedMax =
    maxPrice.trim() !== ""
      ? Number(maxPrice)
      : null;

  const validMin =
    parsedMin !== null &&
    Number.isFinite(parsedMin) &&
    parsedMin >= 0
      ? parsedMin
      : null;

  const validMax =
    parsedMax !== null &&
    Number.isFinite(parsedMax) &&
    parsedMax >= 0
      ? parsedMax
      : null;

  return products.filter((product) => {
    const price =
      Number(product.price || 0);

    if (
      validMin !== null &&
      price < validMin
    ) {
      return false;
    }

    if (
      validMax !== null &&
      price > validMax
    ) {
      return false;
    }

    return true;
  });
}

function sortProducts(
  products: StoreProduct[],
  sort: string
) {
  const result = [...products];

  if (sort === "newest") {
    return result.sort((a, b) => {
      const first = new Date(
        a.createdAt || 0
      ).getTime();

      const second = new Date(
        b.createdAt || 0
      ).getTime();

      return second - first;
    });
  }

  if (sort === "price-asc") {
    return result.sort(
      (a, b) => a.price - b.price
    );
  }

  if (sort === "price-desc") {
    return result.sort(
      (a, b) => b.price - a.price
    );
  }

  if (sort === "name-asc") {
    return result.sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }

  return result.sort((a, b) => {
    const featuredDifference =
      Number(Boolean(b.featured)) -
      Number(Boolean(a.featured));

    if (featuredDifference !== 0) {
      return featuredDifference;
    }

    const first = new Date(
      a.createdAt || 0
    ).getTime();

    const second = new Date(
      b.createdAt || 0
    ).getTime();

    return second - first;
  });
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams?: Promise<ShopSearchParams>;
}) {
  await connectToDatabase();

  const params = searchParams
    ? await searchParams
    : {};

  const availability =
    params.availability || "all";

  const minPrice =
    params.minPrice || "";

  const maxPrice =
    params.maxPrice || "";

  const sort =
    params.sort || "featured";

  const databaseProducts =
    (await Product.find({
      isActive: true,
    })
      .sort({
        createdAt: -1,
      })
      .lean()) as unknown as StoreProduct[];

  /*
    Dynamic categories based on
    actual active products.
  */

  const categories = Array.from(
    new Set(
      databaseProducts.map((product) =>
        normalizeCategory(
          product.category
        )
      )
    )
  ).sort((a, b) =>
    a.localeCompare(b)
  );

  const categoryOptions =
    categories.map((category) => ({
      name: category,
      slug:
        createCategorySlug(
          category
        ),
    }));

  /*
    Dynamic filter information.
    Nothing here is hard-coded.
  */

  const totalProductCount =
    databaseProducts.length;

  const inStockCount =
    databaseProducts.filter(
      (product) =>
        Number(
          product.stock || 0
        ) > 0
    ).length;

  const outOfStockCount =
    databaseProducts.filter(
      (product) =>
        Number(
          product.stock || 0
        ) <= 0
    ).length;

  const highestPrice =
    databaseProducts.reduce(
      (highest, product) =>
        Math.max(
          highest,
          Number(
            product.price || 0
          )
        ),
      0
    );

  /*
    Apply filters.
  */

  let products =
    filterAvailability(
      databaseProducts,
      availability
    );

  products =
    filterPriceRange(
      products,
      minPrice,
      maxPrice
    );

  products =
    sortProducts(
      products,
      sort
    );

  return (
    <div className="nm-store">
      <StoreHeader />

      <main>
        <section id="products" className={styles.catalog}>
          <div className="nm-wrap">
            <nav aria-label="Breadcrumb" className={`nm-breadcrumb ${styles.breadcrumb}`}>
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Shop</span>
            </nav>
            <h1 className="sr-only">Shop products</h1>

            <StoreFilters
              availability={
                availability
              }
              minPrice={
                minPrice
              }
              maxPrice={
                maxPrice
              }
              sort={
                sort
              }
              productCount={
                products.length
              }
              totalProductCount={
                totalProductCount
              }
              highestPrice={
                highestPrice
              }
              inStockCount={
                inStockCount
              }
              outOfStockCount={
                outOfStockCount
              }
              categories={
                categoryOptions
              }
            />

            {products.length === 0 ? (
              <div className="nm-catalog-empty">

                <h2>
                  No matching products
                </h2>

                <p>
                  Try changing the
                  availability or price
                  range.
                </p>

                <Link
                  href="/shop"
                  className="nm-btn nm-btn-primary"
                >
                  Clear Filters
                </Link>

              </div>
            ) : (
              <div className={styles.grid}>
                {products.map((product) => {
                  const image = product.images?.[0];
                  const oldPrice = Number(product.compareAtPrice);
                  const outOfStock = Number(product.stock || 0) <= 0;

                  return (
                    <article key={String(product._id)} className={styles.card}>
                      <Link href={`/products/${product.slug}`} className={styles.link}>
                        <div className={styles.image}>
                          {image ? (
                            <img src={image} alt="" loading="lazy" />
                          ) : (
                            <span className={styles.placeholder}>ORINOCA NATURAL</span>
                          )}
                          {outOfStock && <span className={styles.soldOut}>Sold out</span>}
                        </div>
                        <div className={styles.info}>
                          <div>
                            <h2 className={styles.title}>{product.name}</h2>
                            <p className={styles.brand}>ORINOCA NATURAL</p>
                          </div>
                          <div className={styles.prices}>
                            {oldPrice > product.price && <del>{formatPrice(oldPrice)}</del>}
                            <strong>{formatPrice(product.price)}</strong>
                          </div>
                        </div>
                      </Link>
                    </article>
                  );
                })}
              </div>
            )}

          </div>
        </section>

      </main>

      <StoreFooter />
    </div>
  );
}