import { requireRole } from "@/lib/auth";
import { buyerOrders } from "@/lib/reservations";
import { Heading, Empty } from "@/components/ui";
import { OrderCard } from "@/components/order-card";
export default async function Orders() {
  const user = await requireRole("buyer", "/account/orders");
  const orders = await buyerOrders(user.id);
  return (
    <>
      <Heading title="My orders">
        Your latest 100 campus reservations, always up to date.
      </Heading>
      {orders.length ? (
        <div className="order-list">
          {orders.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
        </div>
      ) : (
        <Empty
          title="Your first find is waiting"
          body="Reserve something you love and it will appear here."
        />
      )}
    </>
  );
}
