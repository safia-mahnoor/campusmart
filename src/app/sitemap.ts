import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { query, sql } from "@/db";
async function urls() {
  "use cache";
  cacheLife("hours");
  cacheTag("products", "vendors");
  return Promise.all([
    query<{ id: string; updated_at: Date } & Record<string, unknown>>(
      sql`SELECT p.id,p.updated_at FROM products p JOIN vendors v ON v.id=p.vendor_id WHERE p.status='published' AND p.deleted_at IS NULL AND v.status='approved' ORDER BY p.id LIMIT 40000`,
    ),
    query<{ slug: string } & Record<string, unknown>>(
      sql`SELECT slug FROM vendors WHERE status='approved'`,
    ),
  ]);
}
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const root = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const [products, vendors] = await urls();
  return [
    { url: root, changeFrequency: "daily", priority: 1 },
    ...[
      "products",
      "vendors",
      "help",
      "help/buying",
      "help/selling",
      "help/orders/refunds",
      "help/safety",
      "help/accounts/privacy",
    ].map((p) => ({ url: `${root}/${p}` })),
    ...products.map((p) => ({
      url: `${root}/products/${p.id}`,
      lastModified: p.updated_at,
    })),
    ...vendors.map((v) => ({ url: `${root}/vendors/${v.slug}` })),
  ];
}
