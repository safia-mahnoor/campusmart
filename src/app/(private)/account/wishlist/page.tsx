import { requireRole } from "@/lib/auth";
import { query, sql } from "@/db";
import { ProductGrid } from "@/components/product-card";
import { Heading, Empty } from "@/components/ui";
import type { Product } from "@/lib/types";
export default async function Wishlist() {
  const user = await requireRole("buyer", "/account/wishlist");
  const items = await query<Product & Record<string, unknown>>(
    sql`SELECT p.*,v.name AS vendor_name,v.slug AS vendor_slug,c.name AS category_name,c.path AS category_path,coalesce(im.url,'/images/books.png') AS image_url,coalesce(rv.rating,0)::float8 AS rating,coalesce(rv.review_count,0)::int AS review_count FROM wishlist_items w JOIN products p ON p.id=w.product_id JOIN vendors v ON v.id=p.vendor_id JOIN categories c ON c.id=p.category_id LEFT JOIN LATERAL(SELECT url FROM product_images WHERE product_id=p.id ORDER BY position LIMIT 1)im ON true LEFT JOIN LATERAL(SELECT avg(rating)::float8 AS rating,count(*)::int AS review_count FROM reviews WHERE product_id=p.id)rv ON true WHERE w.user_id=${user.id}::uuid AND p.status='published' AND p.deleted_at IS NULL AND v.status='approved' ORDER BY p.created_at DESC LIMIT 100`,
  );
  return (
    <>
      <Heading title="Saved for a little later.">
        Your wishlist is private to your account. Open a product to remove it.
      </Heading>
      {items.length ? (
        <ProductGrid products={items} />
      ) : (
        <Empty
          title="Nothing saved just yet"
          body="Use the heart on a product page to keep a find close."
        />
      )}
    </>
  );
}
