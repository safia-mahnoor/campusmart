import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { query, sql } from "@/db";
import { Heading } from "@/components/ui";
import { ActionForm } from "@/components/forms";
import { deleteProductAction } from "@/actions";
import { formatMoney } from "@/lib/validation";
export default async function Products() {
  const user = await requireRole("vendor", "/vendor/products");
  const rows = await query<
    {
      id: string;
      title: string;
      price_cents: number;
      stock: number;
      status: string;
    } & Record<string, unknown>
  >(
    sql`SELECT p.* FROM products p JOIN vendors v ON v.id=p.vendor_id WHERE v.owner_id=${user.id}::uuid AND p.deleted_at IS NULL ORDER BY p.created_at DESC LIMIT 200`,
  );
  return (
    <>
      <Heading title="Your product shelf.">
        Manage your latest 200 listings. Only your own store appears here.
      </Heading>
      <p>
        <Link className="button" href="/vendor/products/new">
          Add a product ↗︎
        </Link>
      </p>
      <div className="data-table">
        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Manage</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.id}>
                <td>
                  <h2>{x.title}</h2>
                  <Link className="text-link" href={"/products/" + x.id}>
                    Public page
                  </Link>
                </td>
                <td>{formatMoney(x.price_cents)}</td>
                <td>{x.stock}</td>
                <td>
                  <span className="badge">{x.status}</span>
                </td>
                <td>
                  <Link
                    className="button secondary"
                    href={"/vendor/products/" + x.id + "/edit"}
                  >
                    Edit
                  </Link>
                  <ActionForm action={deleteProductAction} label="Remove">
                    <input type="hidden" name="id" value={x.id} />
                  </ActionForm>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
