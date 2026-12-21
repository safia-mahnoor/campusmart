import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { query, sql } from "@/db";
import { getProduct, getReviews } from "@/lib/catalogue";
import { uuid, formatMoney } from "@/lib/validation";
import ImageGallery from "@/components/image-gallery";
import StockBadge from "@/components/stock-badge";
import { ReserveForm, WishlistButton, ActionForm } from "@/components/forms";
import { reviewAction } from "@/actions";
export async function generateStaticParams() {
  const rows = await query<{ id: string } & Record<string, unknown>>(
    sql`SELECT id FROM products WHERE status='published' AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 12`,
  );
  return rows.map((x) => ({ id: x.id }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!uuid.safeParse(id).success) return { title: "Product not found" };
  const p = await getProduct(id);
  return p
    ? {
        title: p.title,
        description: p.description.slice(0, 160),
        openGraph: {
          title: p.title,
          description: p.description.slice(0, 160),
          images: [p.image_url],
        },
      }
    : { title: "Product not found" };
}
async function Reviews({ id }: { id: string }) {
  await connection();
  const reviews = await getReviews(id);
  return (
    <section id="reviews" className="reviews">
      <div className="section-title">
        <h2>From the campus community</h2>
        <span>{reviews.length} recent reviews</span>
      </div>
      {reviews.length ? (
        reviews.map((r) => (
          <article className="review" key={r.id}>
            <div>
              <strong>{r.name}</strong>
              <span className="stars" aria-label={r.rating + " out of 5 stars"}>
                {"★".repeat(r.rating)}
              </span>
            </div>
            <p>{r.body}</p>
          </article>
        ))
      ) : (
        <p>No reviews yet. Completed orders can leave the first one.</p>
      )}
      <details className="review-form">
        <summary>Write a review</summary>
        <p className="muted">
          Available to buyers who completed an order for this product.
        </p>
        <ActionForm action={reviewAction} label="Post review">
          <input type="hidden" name="productId" value={id} />
          <label>
            Rating
            <select name="rating" defaultValue="5">
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} stars
                </option>
              ))}
            </select>
          </label>
          <label>
            Your review
            <textarea name="body" required minLength={5} maxLength={1000} />
          </label>
        </ActionForm>
      </details>
    </section>
  );
}
async function Gallery({
  id,
  title,
  fallback,
}: {
  id: string;
  title: string;
  fallback: string;
}) {
  "use cache";
  const { cacheLife, cacheTag } = await import("next/cache");
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("products", `product:${id}`);
  const rows = await query<{ url: string } & Record<string, unknown>>(
    sql`SELECT url FROM product_images WHERE product_id=${id}::uuid ORDER BY position LIMIT 5`,
  );
  return (
    <ImageGallery
      images={rows.length ? rows.map((x) => x.url) : [fallback]}
      title={title}
    />
  );
}
export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const p = await getProduct(id);
  if (!p) notFound();
  const structured = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    description: p.description,
    image: new URL(
      p.image_url,
      process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
    ).toString(),
    sku: p.id,
    offers: {
      "@type": "Offer",
      priceCurrency: "PKR",
      price: (p.price_cents / 100).toFixed(2),
      availability:
        p.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      url: `${process.env.NEXT_PUBLIC_SITE_URL}/products/${id}`,
    },
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structured).replace(/</g, "\\u003c"),
        }}
      />
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <Link href="/products">Marketplace</Link>
        <span>/</span>
        <Link href={"/categories/" + p.category_path}>{p.category_name}</Link>
      </nav>
      <section className="product-detail">
        <Gallery id={id} title={p.title} fallback={p.image_url} />
        <div className="detail-copy">
          <Link className="eyebrow" href={"/vendors/" + p.vendor_slug}>
            {p.vendor_name} ↗︎
          </Link>
          <h1>{p.title}</h1>
          <span className="stars">
            ★{" "}
            {p.review_count
              ? p.rating.toFixed(1) + " · " + p.review_count + " reviews"
              : "A fresh find"}
          </span>
          <p className="detail-price">{formatMoney(p.price_cents)}</p>
          <p>{p.description}</p>
          <StockBadge id={id} />
          <ReserveForm productId={id} stock={p.stock} />
          <WishlistButton productId={id} />
          <div className="pickup-note">
            <strong>Good to know</strong>
            <p>
              Reserve online and arrange a safe campus pickup with the seller.
              No payment is taken on this website.
            </p>
          </div>
        </div>
      </section>
      <Suspense
        fallback={
          <section id="reviews" className="reviews">
            <h2>Community reviews</h2>
            <div className="skeleton-line" />
            <div className="skeleton-line" />
          </section>
        }
      >
        <Reviews id={id} />
      </Suspense>
    </>
  );
}
