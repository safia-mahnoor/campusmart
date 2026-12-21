import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { buyerOrders } from "@/lib/reservations";
import { uuid, formatMoney } from "@/lib/validation";
import { Heading } from "@/components/ui";
import { OrderCard } from "@/components/order-card";
import { ActionForm } from "@/components/forms";
import { orderStatusAction } from "@/actions";
export default async function OrderPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const user = await requireRole("buyer", "/account/orders");
  const { orderId } = await params;
  if (!uuid.safeParse(orderId).success) notFound();
  const [order] = await buyerOrders(user.id, orderId);
  if (!order) notFound();
  return (
    <>
      <Heading title="Your campus reservation">
        Order {order.id.slice(0, 8)} · {order.status}
      </Heading>
      <OrderCard order={order} />
      <section className="panel">
        <h2>What happens next?</h2>
        <p>
          The seller will confirm your reservation, then mark it complete after
          campus pickup. No online payment was taken.
        </p>
        <p>
          Total: <strong>{formatMoney(order.total_cents)}</strong>
        </p>
        <Link className="text-link" href={"/products/" + order.product_id}>
          View the product →
        </Link>
        {["reserved", "confirmed"].includes(order.status) && (
          <ActionForm action={orderStatusAction} label="Cancel reservation">
            <input type="hidden" name="orderId" value={order.id} />
            <input type="hidden" name="status" value="cancelled" />
            <p className="muted">
              Cancellation returns your reserved units to the product’s stock.
            </p>
          </ActionForm>
        )}
        {order.status === "completed" && (
          <p>
            <Link
              className="button"
              href={"/products/" + order.product_id + "#reviews"}
            >
              Leave a review
            </Link>
          </p>
        )}
      </section>
    </>
  );
}
