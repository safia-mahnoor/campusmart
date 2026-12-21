import Link from "next/link";
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main id="main" className="auth-shell">
      <Link className="brand" href="/">
        campus<span>mart</span>
        <span className="brand-dot" aria-hidden="true">
          ●
        </span>
      </Link>
      <div className="auth-card">{children}</div>
      <Link className="muted" href="/products">
        ← Back to exploring
      </Link>
    </main>
  );
}
