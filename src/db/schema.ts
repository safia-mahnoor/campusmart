import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  primaryKey,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
export const users = pgTable("users", {
  id: uuid().primaryKey().defaultRandom(),
  email: text().notNull().unique(),
  password_hash: text().notNull(),
  name: text().notNull(),
  role: text().notNull(),
  created_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
});
export const sessions = pgTable(
  "sessions",
  {
    id: uuid().primaryKey().defaultRandom(),
    user_id: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expires_at: timestamp({ withTimezone: true }).notNull(),
  },
  (t) => [index("sessions_user_idx").on(t.user_id)],
);
export const vendors = pgTable("vendors", {
  id: uuid().primaryKey().defaultRandom(),
  owner_id: uuid()
    .notNull()
    .unique()
    .references(() => users.id),
  slug: text().notNull().unique(),
  name: text().notNull(),
  description: text().notNull().default(""),
  status: text().notNull().default("pending"),
});
export const categories = pgTable("categories", {
  id: uuid().primaryKey().defaultRandom(),
  parent_id: uuid(),
  slug: text().notNull(),
  name: text().notNull(),
  path: text().notNull().unique(),
});
export const products = pgTable("products", {
  id: uuid().primaryKey().defaultRandom(),
  vendor_id: uuid()
    .notNull()
    .references(() => vendors.id),
  category_id: uuid()
    .notNull()
    .references(() => categories.id),
  title: text().notNull(),
  description: text().notNull(),
  price_cents: integer().notNull(),
  stock: integer().notNull(),
  status: text().notNull().default("draft"),
  deleted_at: timestamp({ withTimezone: true }),
  created_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
  updated_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
});
export const productImages = pgTable(
  "product_images",
  {
    id: uuid().primaryKey().defaultRandom(),
    product_id: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text().notNull(),
    position: integer().notNull().default(0),
  },
  (t) => [index("images_product_idx").on(t.product_id)],
);
export const orders = pgTable(
  "orders",
  {
    id: uuid().primaryKey().defaultRandom(),
    buyer_id: uuid()
      .notNull()
      .references(() => users.id),
    vendor_id: uuid()
      .notNull()
      .references(() => vendors.id),
    status: text().notNull().default("reserved"),
    total_cents: integer().notNull(),
    request_id: uuid().notNull(),
    created_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("orders_idempotency_idx").on(t.buyer_id, t.request_id)],
);
export const orderItems = pgTable("order_items", {
  id: uuid().primaryKey().defaultRandom(),
  order_id: uuid()
    .notNull()
    .references(() => orders.id),
  product_id: uuid()
    .notNull()
    .references(() => products.id),
  quantity: integer().notNull(),
  unit_price_cents: integer().notNull(),
});
export const reviews = pgTable(
  "reviews",
  {
    id: uuid().primaryKey().defaultRandom(),
    product_id: uuid()
      .notNull()
      .references(() => products.id),
    user_id: uuid()
      .notNull()
      .references(() => users.id),
    rating: integer().notNull(),
    body: text().notNull(),
    created_at: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("reviews_product_user_key").on(t.product_id, t.user_id)],
);
export const wishlistItems = pgTable(
  "wishlist_items",
  {
    user_id: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    product_id: uuid()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.user_id, t.product_id] })],
);
