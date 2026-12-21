import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { query, sql } from "@/db";
import { Heading } from "@/components/ui";
import { Stats } from "@/components/area";
import { ActionForm } from "@/components/forms";
import { vendorProfileAction } from "@/actions";
import { formatMoney } from "@/lib/validation";
import type { Vendor } from "@/lib/types";
export default async function Dashboard() {
  const user = await requireRole("vendor", "/vendor/dashboard");
  const [v] = await query<Vendor & Record<string, unknown>>(
    sql`SELECT * FROM vendors WHERE owner_id=${user.id}::uuid`,
  );
  if (!v) return <p>No vendor profile found.</p>;
  const [counts] = await query<
    { products: number; orders: number; revenue: number } & Record<
      string,
      unknown
    >
  >(
    sql`SELECT(SELECT count(*)::int FROM products WHERE vendor_id=${v.id}::uuid AND deleted_at IS NULL)AS products,(SELECT count(*)::int FROM orders WHERE vendor_id=${v.id}::uuid AND status IN('reserved','confirmed'))AS orders,(SELECT coalesce(sum(total_cents),0)::int FROM orders WHERE vendor_id=${v.id}::uuid AND status='completed')AS revenue`,
  );
  return (
    <>
      <Heading eyebrow={v.status + " store"} title="Your store, at a glance.">
        Welcome back to {v.name}.
      </Heading>
      {v.status !== "approved" && (
        <p className="notice">
          Your store is {v.status}. You can edit your profile and save drafts.
          Publishing and new reservations require admin approval.
        </p>
      )}
      <Stats
        items={[
          { label: "Listed products", value: counts.products },
          { label: "Incoming orders", value: counts.orders },
          { label: "Completed sales", value: formatMoney(counts.revenue) },
        ]}
      />
      <Link className="button" href="/vendor/products/new">
        Add a product ↗︎
      </Link>
      <section className="panel">
        <h2>Make your store feel like you</h2>
        <ActionForm action={vendorProfileAction} label="Save store profile">
          <label>
            Store name
            <input
              name="name"
              defaultValue={v.name}
              minLength={3}
              maxLength={80}
              required
            />
          </label>
          <label>
            About your store
            <textarea
              name="description"
              defaultValue={v.description}
              maxLength={1500}
            />
          </label>
        </ActionForm>
        <p>
          <Link className="text-link" href={"/vendors/" + v.slug}>
            Open public storefront →
          </Link>
        </p>
      </section>
    </>
  );
}
