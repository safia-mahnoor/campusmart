import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { query, sql } from "@/db";
import { uuid } from "@/lib/validation";
import { ProductEditor } from "@/components/product-editor";
import { Heading } from "@/components/ui";
import type { Product } from "@/lib/types";
export default async function Edit({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireRole("vendor", "/vendor/products");
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const [product] = await query<Product & Record<string, unknown>>(
    sql`SELECT p.* FROM products p JOIN vendors v ON v.id=p.vendor_id WHERE p.id=${id}::uuid AND v.owner_id=${user.id}::uuid AND p.deleted_at IS NULL`,
  );
  if (!product) notFound();
  return (
    <>
      <Heading title="A little update goes a long way.">
        Edit your listing. Publish now refreshes cached public data immediately.
      </Heading>
      <ProductEditor product={product} />
    </>
  );
}
