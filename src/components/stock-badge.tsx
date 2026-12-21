"use client";
import { useEffect, useState } from "react";
export default function StockBadge({ id }: { id: string }) {
  const [stock, setStock] = useState<number | null>(null);
  const [offline, setOffline] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const refresh = () =>
      fetch(`/api/products/${id}/stock`, {
        cache: "no-store",
        signal: controller.signal,
      })
        .then((r) => {
          if (!r.ok) throw new Error();
          return r.json();
        })
        .then((d) => {
          setStock(d.stock);
          setOffline(false);
        })
        .catch(() => {
          if (!controller.signal.aborted) setOffline(true);
        });
    void refresh();
    const timer = setInterval(refresh, 5000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [id]);
  return (
    <span className="live-stock" aria-live="polite">
      <i aria-hidden="true" />
      {offline
        ? "Stock temporarily unavailable"
        : stock === null
          ? "Checking live stock…"
          : stock > 0
            ? `${stock} available · live stock`
            : "Currently out of stock"}
    </span>
  );
}
