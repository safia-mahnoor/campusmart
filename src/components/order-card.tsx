import Link from "next/link";
import Image from "next/image";
import type { Order } from "@/lib/types";
import { formatMoney } from "@/lib/validation";
export function OrderCard({ order: o }: { order: Order }) {
  return (
    <article className="order-card">
      <Image src={o.image_url} alt={o.title} width={90} height={90} />
      <div>
        <span className="badge">{o.status}</span>
        <h2>
          <Link href={"/account/orders/" + o.id}>{o.title}</Link>
        </h2>
        <p>
          {new Date(o.created_at).toLocaleDateString("en-GB")} · Quantity{" "}
          {o.quantity}
        </p>
      </div>
      <div className="order-end">
        <strong>{formatMoney(o.total_cents)}</strong>
        <p>
          <Link className="text-link" href={"/account/orders/" + o.id}>
            View order →
          </Link>
        </p>
      </div>
    </article>
  );
}
