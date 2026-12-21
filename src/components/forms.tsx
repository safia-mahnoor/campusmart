"use client";
import { useActionState, useRef, useState } from "react";
import { reserveAction, wishlistAction } from "@/actions";
import { initialState, type ActionState } from "@/lib/types";
export function ActionForm({
  action,
  children,
  label = "Save",
  className = "stack",
  prepareImages = false,
}: {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  label?: string;
  className?: string;
  prepareImages?: boolean;
}) {
  const [state, formAction, pending] = useActionState(
    async (previous: ActionState, form: FormData) => {
      if (prepareImages) {
        try {
          const { prepareImageForm } = await import("@/lib/prepare-image-form");
          await prepareImageForm(form);
        } catch (error) {
          return {
            ok: false,
            message:
              error instanceof Error
                ? error.message
                : "The pictures could not be prepared.",
          };
        }
      }
      return action(previous, form);
    },
    initialState,
  );
  return (
    <form action={formAction} className={className}>
      {children}
      <p
        className={state.ok ? "success" : "form-error"}
        role="status"
        aria-live="polite"
      >
        {state.message}
      </p>
      <button className="button" disabled={pending} type="submit">
        {pending ? "Please wait…" : label}
      </button>
    </form>
  );
}
export function UploadInput() {
  return (
    <label>
      Product images{" "}
      <span className="muted">
        Up to five JPG, PNG or WebP files; 5 MB each. New uploads replace the
        current gallery. Pictures are resized automatically before uploading.
      </span>
      <input
        type="file"
        name="images"
        multiple
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          const invalid =
            files.length > 5 ||
            files.some(
              (x) =>
                x.size > 5 * 1024 * 1024 ||
                !["image/jpeg", "image/png", "image/webp"].includes(x.type),
            );
          e.target.setCustomValidity(
            invalid
              ? "Choose up to five supported images, no larger than 5 MB each."
              : "",
          );
          e.target.reportValidity();
        }}
      />
    </label>
  );
}
export function ReserveForm({
  productId,
  stock,
}: {
  productId: string;
  stock: number;
}) {
  const request = useRef<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [state, action, pending] = useActionState(
    async (previous: ActionState, form: FormData) => {
      request.current ??= crypto.randomUUID();
      form.set("requestId", request.current);
      return reserveAction(previous, form);
    },
    initialState,
  );
  return (
    <form action={action} className="reserve-form">
      <input type="hidden" name="productId" value={productId} />
      <label htmlFor="quantity">Quantity</label>
      <div className="reserve-controls">
        <div className="quantity">
          <button
            aria-label="Decrease quantity"
            type="button"
            disabled={quantity <= 1}
            onClick={() => setQuantity((q) => q - 1)}
          >
            −
          </button>
          <input
            id="quantity"
            name="quantity"
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            type="number"
            min={1}
            max={20}
            required
          />
          <button
            aria-label="Increase quantity"
            type="button"
            disabled={quantity >= 20}
            onClick={() => setQuantity((q) => q + 1)}
          >
            +
          </button>
        </div>
        <button className="button" disabled={pending || stock === 0}>
          {pending
            ? "Reserving…"
            : stock === 0
              ? "Out of stock"
              : "Reserve item ↗︎"}
        </button>
      </div>
      <p className="form-error" role="status">
        {state.message}
      </p>
    </form>
  );
}
export function WishlistButton({ productId }: { productId: string }) {
  const [state, action, pending] = useActionState(wishlistAction, initialState);
  return (
    <form action={action}>
      <input type="hidden" name="productId" value={productId} />
      <button className="button secondary full" disabled={pending}>
        ♡ Save / remove wishlist
      </button>
      <p role="status" className={state.ok ? "success" : "form-error"}>
        {state.message}
      </p>
    </form>
  );
}
