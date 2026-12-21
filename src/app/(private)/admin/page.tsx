import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { query, sql } from "@/db";
import { Heading } from "@/components/ui";
import { Stats } from "@/components/area";
export default async function Admin() {
  await requireRole("admin", "/admin");
  const [counts] = await query<
    {
      users: number;
      vendors: number;
      products: number;
      pending: number;
      orders: number;
      reviews: number;
    } & Record<string, unknown>
  >(
    sql`SELECT(SELECT count(*)::int FROM users)users,(SELECT count(*)::int FROM vendors)vendors,(SELECT count(*)::int FROM products WHERE deleted_at IS NULL)products,(SELECT count(*)::int FROM vendors WHERE status='pending')pending,(SELECT count(*)::int FROM orders)orders,(SELECT count(*)::int FROM reviews)reviews`,
  );
  return (
    <>
      <Heading
        eyebrow="Keep the campus marketplace healthy"
        title="The bigger picture."
      >
        Fresh platform statistics, visible only to administrators.
      </Heading>
      <Stats
        items={[
          { label: "Community members", value: counts.users },
          { label: "Campus sellers", value: counts.vendors },
          { label: "Listed products", value: counts.products },
        ]}
      />
      <Stats
        items={[
          { label: "Awaiting approval", value: counts.pending },
          { label: "Orders placed", value: counts.orders },
          { label: "Community reviews", value: counts.reviews },
        ]}
      />
      <div className="panel">
        <h2>Moderation desk</h2>
        <p>
          Approve new stores, suspend unsafe sellers and remove inappropriate
          listings or reviews.
        </p>
        <div className="hero-actions">
          <Link className="button" href="/admin/vendors">
            Review vendors
          </Link>
          <Link className="button secondary" href="/admin/reports">
            Moderate content
          </Link>
        </div>
      </div>
    </>
  );
}
