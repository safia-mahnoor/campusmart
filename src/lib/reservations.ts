import { db, query, sql } from "@/db";
import { AppError, type Order, type OrderStatus, type Session } from "./types";
import { allowedTransitions } from "./validation";
export async function reserveProduct(
  user: Session,
  input: { productId: string; quantity: number; requestId: string },
) {
  if (user.role !== "buyer")
    throw new AppError(
      403,
      "BUYER_ONLY",
      "Use a buyer account to reserve a product.",
    );
  return db.transaction(async (tx) => {
    // Serialise retries for this buyer/request key before checking for an existing order.
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtext(${user.id}),hashtext(${input.requestId}))`,
    );
    const previous = (
      await tx.execute<{ id: string }>(
        sql`SELECT id FROM orders WHERE buyer_id=${user.id}::uuid AND request_id=${input.requestId}::uuid`,
      )
    ).rows[0];
    if (previous) return { id: previous.id, replayed: true };
    // Serialise moderation with admission, so suspended vendors cannot sell new stock.
    const vendor = (
      await tx.execute<{ id: string; status: string }>(
        sql`SELECT v.id,v.status FROM vendors v JOIN products p ON p.vendor_id=v.id WHERE p.id=${input.productId}::uuid FOR SHARE OF v`,
      )
    ).rows[0];
    if (!vendor || vendor.status !== "approved")
      throw new AppError(404, "NOT_FOUND", "This product is not available.");
    const product = (
      await tx.execute<{ id: string; vendor_id: string; price_cents: number }>(
        sql`UPDATE products SET stock=stock-${input.quantity},updated_at=now() WHERE id=${input.productId}::uuid AND stock>=${input.quantity} AND status='published' AND deleted_at IS NULL RETURNING id,vendor_id,price_cents`,
      )
    ).rows[0];
    if (!product)
      throw new AppError(
        409,
        "OUT_OF_STOCK",
        "Not enough stock remains. Please choose a smaller quantity or another item.",
      );
    const order = (
      await tx.execute<{ id: string }>(
        sql`INSERT INTO orders(buyer_id,vendor_id,total_cents,request_id) VALUES(${user.id}::uuid,${product.vendor_id}::uuid,${product.price_cents * input.quantity},${input.requestId}::uuid) RETURNING id`,
      )
    ).rows[0];
    await tx.execute(
      sql`INSERT INTO order_items(order_id,product_id,quantity,unit_price_cents) VALUES(${order.id}::uuid,${product.id}::uuid,${input.quantity},${product.price_cents})`,
    );
    return { id: order.id, replayed: false };
  });
}
export async function changeOrderStatus(
  user: Session,
  orderId: string,
  next: OrderStatus,
) {
  await db.transaction(async (tx) => {
    const order = (
      await tx.execute<{
        id: string;
        buyer_id: string;
        vendor_id: string;
        status: OrderStatus;
      }>(sql`SELECT * FROM orders WHERE id=${orderId}::uuid FOR UPDATE`)
    ).rows[0];
    if (!order) throw new AppError(404, "NOT_FOUND", "Order not found.");
    if (user.role === "vendor") {
      const owns = (
        await tx.execute(
          sql`SELECT 1 FROM vendors WHERE id=${order.vendor_id}::uuid AND owner_id=${user.id}::uuid AND status='approved'`,
        )
      ).rows.length;
      if (!owns) throw new AppError(404, "NOT_FOUND", "Order not found.");
    } else if (
      user.role !== "buyer" ||
      order.buyer_id !== user.id ||
      next !== "cancelled"
    )
      throw new AppError(404, "NOT_FOUND", "Order not found.");
    if (!allowedTransitions[order.status].includes(next))
      throw new AppError(
        409,
        "INVALID_TRANSITION",
        `Cannot change ${order.status} to ${next}.`,
      );
    if (next === "cancelled")
      await tx.execute(
        sql`UPDATE products p SET stock=p.stock+oi.quantity,updated_at=now() FROM order_items oi WHERE oi.order_id=${orderId}::uuid AND p.id=oi.product_id`,
      );
    await tx.execute(
      sql`UPDATE orders SET status=${next} WHERE id=${orderId}::uuid`,
    );
  });
}
export async function buyerOrders(userId: string, orderId?: string) {
  return query<Order & Record<string, unknown>>(
    sql`SELECT o.*,p.title,p.id AS product_id,oi.quantity,u.name AS buyer_name,coalesce(im.url,'/images/books.png') AS image_url FROM orders o JOIN order_items oi ON oi.order_id=o.id JOIN products p ON p.id=oi.product_id JOIN users u ON u.id=o.buyer_id LEFT JOIN LATERAL(SELECT url FROM product_images WHERE product_id=p.id ORDER BY position LIMIT 1)im ON true WHERE o.buyer_id=${userId}::uuid ${orderId ? sql`AND o.id=${orderId}::uuid` : sql``} ORDER BY o.created_at DESC,o.id DESC LIMIT 100`,
  );
}
