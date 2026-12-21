"use client";
import Link from "next/link";
export default function ErrorView({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="empty">
      <span className="eyebrow">A small bump in the road</span>
      <h1>We couldn’t load this page.</h1>
      <p>
        Check your connection and make sure the database is running, then try
        again.
      </p>
      <button className="button" onClick={() => reset()}>
        Try again
      </button>{" "}
      <Link className="button secondary" href="/">
        Go home
      </Link>
    </section>
  );
}
