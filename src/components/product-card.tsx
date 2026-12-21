import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { formatMoney } from "@/lib/validation";
import styles from "./product-card.module.css";
export function ProductCard({
  product: p,
  priority = false,
}: {
  product: Product;
  priority?: boolean;
}) {
  return (
    <article className={styles.card}>
      <Link className={styles.picture} href={"/products/" + p.id}>
        <Image
          src={p.image_url}
          alt={p.title}
          fill
          sizes="(max-width:600px) 46vw,(max-width:1000px) 30vw,260px"
          priority={priority}
        />
        {p.stock <= 2 && (
          <span className={styles.stock}>
            {p.stock === 0 ? "Reserved out" : "Only " + p.stock + " left"}
          </span>
        )}
        <span className={styles.arrow} aria-hidden="true">
          ↗︎
        </span>
      </Link>
      <div className={styles.info}>
        <Link
          className={styles.category}
          href={"/categories/" + p.category_path}
        >
          {p.category_name}
        </Link>
        <h2>
          <Link href={"/products/" + p.id}>{p.title}</Link>
        </h2>
        <div className={styles.meta}>
          <Link href={"/vendors/" + p.vendor_slug}>{p.vendor_name}</Link>
          <span
            aria-label={
              p.review_count
                ? p.rating.toFixed(1) + " out of 5 stars"
                : "No reviews yet"
            }
          >
            ★ {p.review_count ? p.rating.toFixed(1) : "New"}
          </span>
        </div>
        <div className={styles.bottom}>
          <strong>{formatMoney(p.price_cents)}</strong>
          <span>Campus pickup</span>
        </div>
      </div>
    </article>
  );
}
export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="product-grid">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i === 0} />
      ))}
    </div>
  );
}
