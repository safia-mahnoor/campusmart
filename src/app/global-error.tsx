"use client";
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <main
          style={{
            fontFamily: "sans-serif",
            maxWidth: 600,
            margin: "15vh auto",
            padding: 30,
          }}
        >
          <h1>CampusMart needs a moment.</h1>
          <p>
            An unexpected error interrupted the page. Your saved orders are
            stored in the database.
          </p>
          <button onClick={() => reset()}>Try again</button>
        </main>
      </body>
    </html>
  );
}
