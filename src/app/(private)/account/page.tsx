import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { query, sql } from "@/db";
import { Heading } from "@/components/ui";
import { Stats } from "@/components/area";
export default async function Account() {
  const user = await requireRole("buyer", "/account");
  const [counts] = await query<
    { orders: number; wishlist: number; active: number } & Record<
      string,
      unknown
    >
  >(
    sql`SELECT(SELECT count(*)::int FROM orders WHERE buyer_id=${user.id}::uuid)AS orders,(SELECT count(*)::int FROM wishlist_items WHERE user_id=${user.id}::uuid)AS wishlist,(SELECT count(*)::int FROM orders WHERE buyer_id=${user.id}::uuid AND status IN('reserved','confirmed'))AS active`,
  );
  return (
    <>
      <Heading
        eyebrow="Your campus, in one place"
        title={`Hello, ${user.name.split(" ")[0]}.`}
      >
        Good finds are even better when they find a new home.
      </Heading>
      <Stats
        items={[
          { label: "Your orders", value: counts.orders },
          { label: "Active reservations", value: counts.active },
          { label: "Saved finds", value: counts.wishlist },
        ]}
      />
      <div className="panel">
        <h2>What would you like to do?</h2>
        <p>
          Track a recent reservation, revisit a saved item or discover something
          new.
        </p>
        <div className="hero-actions">
          <Link className="button" href="/account/orders">
            View my orders
          </Link>
          <Link className="button secondary" href="/products">
            Explore the marketplace
          </Link>
        </div>
      </div>
    </>
  );
}
