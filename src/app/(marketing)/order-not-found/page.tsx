import { Empty } from "@/components/ui";
export const metadata = {
  title: "Order not found",
  robots: { index: false, follow: false },
};
export default function MissingOrder() {
  return (
    <div className="container content">
      <Empty
        title="That order isn’t in your account."
        body="Check your order history. Another buyer’s reservation is private."
        href="/account/orders"
        label="My orders"
      />
    </div>
  );
}
