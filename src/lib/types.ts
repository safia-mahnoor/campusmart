export type Role = "buyer" | "vendor" | "admin";
export type OrderStatus = "reserved" | "confirmed" | "completed" | "cancelled";
export interface Session {
  id: string;
  email: string;
  name: string;
  role: Role;
  sessionId: string;
}
export interface Product {
  id: string;
  vendor_id: string;
  category_id: string;
  title: string;
  description: string;
  price_cents: number;
  stock: number;
  status: "draft" | "published";
  created_at: Date;
  updated_at: Date;
  vendor_name: string;
  vendor_slug: string;
  category_name: string;
  category_path: string;
  image_url: string;
  rating: number;
  review_count: number;
}
export interface Vendor {
  id: string;
  owner_id: string;
  slug: string;
  name: string;
  description: string;
  status: "pending" | "approved" | "suspended";
  product_count?: number;
}
export interface Category {
  id: string;
  parent_id: string | null;
  slug: string;
  name: string;
  path: string;
}
export interface Order {
  id: string;
  buyer_id: string;
  vendor_id: string;
  status: OrderStatus;
  total_cents: number;
  created_at: Date;
  title: string;
  quantity: number;
  product_id: string;
  buyer_name: string;
  image_url: string;
}
export interface Review {
  id: string;
  product_id: string;
  user_id: string;
  rating: number;
  body: string;
  created_at: Date;
  name: string;
}
export type ActionState = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string[] | undefined>;
};
export const initialState: ActionState = { ok: false, message: "" };
export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}
