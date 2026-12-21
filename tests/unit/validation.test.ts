import { describe, it, expect } from "vitest";
import {
  cents,
  safeNext,
  registerSchema,
  reservationSchema,
  reviewSchema,
  productSchema,
  filtersSchema,
  allowedTransitions,
} from "../../src/lib/validation";
const id = "00000004-0000-4000-8000-000000000001";
describe("money stored as integer minor units", () => {
  it("converts whole rupees to cents", () =>
    expect(cents("1250")).toBe(125000));
  it("keeps two decimal places exactly", () =>
    expect(cents("12.34")).toBe(1234));
  it("pads a single decimal place", () => expect(cents("12.3")).toBe(1230));
  it.each(["0", "-5", "1.001", "NaN", "Infinity", "1e3", "1000001.00"])(
    "rejects invalid price %s",
    (v) => expect(() => cents(v)).toThrow(),
  );
});
describe("safe login return paths", () => {
  it("preserves a relative product route", () =>
    expect(safeNext("/products/" + id + "?ref=campus")).toBe(
      "/products/" + id + "?ref=campus",
    ));
  it.each([
    "https://bad.test",
    "//bad.test",
    "/\\bad.test",
    "/%2f%2fbad.test",
    "/bad%0d%0aLocation:test",
    "/%",
  ])("blocks unsafe redirect %s", (v) => expect(safeNext(v)).toBe("/account"));
});
describe("server-side business validation", () => {
  it("does not allow public registration as admin", () =>
    expect(
      registerSchema.safeParse({
        name: "Test User",
        email: "test@example.test",
        password: "TestPassword123!",
        role: "admin",
      }).success,
    ).toBe(false));
  it("requires a store name for vendor registration", () =>
    expect(
      registerSchema.safeParse({
        name: "Test User",
        email: "test@example.test",
        password: "TestPassword123!",
        role: "vendor",
      }).success,
    ).toBe(false));
  it("rejects bcrypt passwords over 72 UTF-8 bytes", () =>
    expect(
      registerSchema.safeParse({
        name: "Test User",
        email: "test@example.test",
        password: "€".repeat(30),
        role: "buyer",
      }).success,
    ).toBe(false));
  it("rejects zero quantity", () =>
    expect(
      reservationSchema.safeParse({ productId: id, quantity: 0, requestId: id })
        .success,
    ).toBe(false));
  it("rejects fractional quantity", () =>
    expect(
      reservationSchema.safeParse({
        productId: id,
        quantity: 1.5,
        requestId: id,
      }).success,
    ).toBe(false));
  it("rejects malformed product IDs", () =>
    expect(
      reservationSchema.safeParse({
        productId: "1 OR 1=1",
        quantity: 1,
        requestId: id,
      }).success,
    ).toBe(false));
  it("rejects ratings outside one to five", () =>
    expect(
      reviewSchema.safeParse({
        productId: id,
        rating: 6,
        body: "A valid comment.",
      }).success,
    ).toBe(false));
  it("rejects inverted price ranges", () =>
    expect(filtersSchema.safeParse({ min: 20, max: 10 }).success).toBe(false));
  it("rejects negative stock", () =>
    expect(
      productSchema.safeParse({
        title: "Good title",
        description: "A useful description.",
        categoryId: id,
        price: "12.00",
        stock: -1,
        status: "published",
      }).success,
    ).toBe(false));
  it("makes completed and cancelled orders final", () => {
    expect(allowedTransitions.completed).toEqual([]);
    expect(allowedTransitions.cancelled).toEqual([]);
  });
});
