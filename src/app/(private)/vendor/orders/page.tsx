import { requireRole } from "@/lib/auth";
import { query, sql } from "@/db";
import { Heading } from "@/components/ui";
import { ActionForm } from "@/components/forms";
import { orderStatusAction } from "@/actions";
import { allowedTransitions, formatMoney } from "@/lib/validation";
export default async function Incoming() {
  const user = await requireRole("vendor", "/vendor/orders");
  const rows = await query<
    {
      id: string;
      status: string;
      total_cents: number;
      title: string;
      quantity: number;
      name: string;
    } & Record<string, unknown>
  >(
    sql`SELECT o.*,p.title,i.quantity,u.name FROM orders o JOIN vendors v ON v.id=o.vendor_id JOIN order_items i ON i.order_id=o.id JOIN products p ON p.id=i.product_id JOIN users u ON u.id=o.buyer_id WHERE v.owner_id=${user.id}::uuid ORDER BY o.created_at DESC LIMIT 100`,
  );
  return (
    <>
      <Heading title="Your incoming orders.">
        Confirm reservations and mark completed campus pickups.
      </Heading>
      <div className="data-table">
        <table>
          <thead>
            <tr>
              <th>Order / buyer</th>
              <th>Product</th>
              <th>Total</th>
              <th>Status</th>
              <th>Update</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id}>
                <td>
                  {o.id.slice(0, 8)}
                  <br />
                  {o.name}
                </td>
                <td>
                  {o.title}
                  <br />
                  Quantity {o.quantity}
                </td>
                <td>{formatMoney(o.total_cents)}</td>
                <td>
                  <span className="badge">{o.status}</span>
                </td>
                <td>
                  {allowedTransitions[o.status]?.length ? (
                    <ActionForm action={orderStatusAction} label="Update">
                      <input type="hidden" name="orderId" value={o.id} />
                      <label>
                        <span className="sr-only">New status</span>
                        <select name="status">
                          {allowedTransitions[o.status].map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </label>
                    </ActionForm>
                  ) : (
                    <span>Final status</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
