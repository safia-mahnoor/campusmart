import { z } from "zod";
export const uuid = z.uuid();
export function safeNext(value: unknown): string {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\r\n\x00]/.test(value)
  )
    return "/account";
  try {
    const decoded = decodeURIComponent(value);
    if (
      decoded.startsWith("//") ||
      decoded.includes("\\") ||
      /[\r\n\x00]/.test(decoded)
    )
      return "/account";
  } catch {
    return "/account";
  }
  return value;
}
export function cents(value: string): number {
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(value))
    throw new Error("Enter a price with at most two decimal places.");
  const [whole, fraction = ""] = value.split(".");
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (amount < 1 || amount > 100_000_000)
    throw new Error("Price must be between 0.01 and 1,000,000.00.");
  return amount;
}
export const loginSchema = z.object({
  email: z
    .email()
    .max(254)
    .transform((x) => x.toLowerCase().trim()),
  password: z.string().min(1).max(128),
  next: z.string().optional(),
});
export const registerSchema = loginSchema
  .extend({
    name: z.string().trim().min(2).max(80),
    password: z
      .string()
      .min(10, "Use at least 10 characters.")
      .max(72)
      .refine(
        (v) => new TextEncoder().encode(v).length <= 72,
        "Password must not exceed 72 UTF-8 bytes.",
      ),
    role: z.enum(["buyer", "vendor"]),
    vendorName: z.string().trim().max(80).optional(),
  })
  .refine((x) => x.role !== "vendor" || (x.vendorName?.length ?? 0) >= 3, {
    message: "Enter a shop name of at least three characters.",
    path: ["vendorName"],
  });
export const productSchema = z.object({
  id: uuid.optional(),
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(10).max(3000),
  categoryId: uuid,
  price: z.string().refine((v) => {
    try {
      cents(v);
      return true;
    } catch {
      return false;
    }
  }, "Enter a valid price (up to two decimals)."),
  stock: z.coerce.number().int().min(0).max(100000),
  status: z.enum(["draft", "published"]),
  publishNow: z.boolean().default(false),
});
export const reservationSchema = z.object({
  productId: uuid,
  quantity: z.coerce.number().int().min(1).max(20),
  requestId: uuid,
});
export const reviewSchema = z.object({
  productId: uuid,
  rating: z.coerce.number().int().min(1).max(5),
  body: z.string().trim().min(5).max(1000),
});
export const orderStatusSchema = z.object({
  orderId: uuid,
  status: z.enum(["confirmed", "completed", "cancelled"]),
});
export const filtersSchema = z
  .object({
    q: z.string().trim().max(100).default(""),
    category: z
      .string()
      .regex(/^[a-z0-9/-]*$/)
      .max(120)
      .default(""),
    min: z.coerce.number().min(0).max(1000000).optional(),
    max: z.coerce.number().min(0).max(1000000).optional(),
    sort: z.enum(["newest", "price-asc", "price-desc"]).default("newest"),
    page: z.coerce.number().int().min(1).max(10000).default(1),
    cursor: z.string().max(600).optional(),
  })
  .refine((x) => x.min === undefined || x.max === undefined || x.min <= x.max, {
    message: "Minimum price must not exceed maximum price.",
    path: ["min"],
  });
export type Filters = z.infer<typeof filtersSchema>;
export const allowedTransitions: Record<string, readonly string[]> = {
  reserved: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};
export function formatMoney(value: number) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value / 100);
}
