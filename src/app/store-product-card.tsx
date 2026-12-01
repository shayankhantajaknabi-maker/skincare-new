import Link from "next/link";
import { formatPrice } from "@/lib/format-price";
import styles from "./store-product-card.module.css";

type CardProduct = {
  name: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  stock?: number;
  images?: string[];
};

export default function StoreProductCard({ product }: { product: CardProduct }) {
  const image = product.images?.[0];
  const oldPrice = Number(product.compareAtPrice);
  const outOfStock = product.stock !== undefined && product.stock <= 0;

  return (
    <article className={styles.card}>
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
            <h3 className={styles.title}>{product.name}</h3>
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
}
