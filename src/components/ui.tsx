import Link from "next/link";
export function Skeleton() {
  return (
    <div
      className="container skeleton-grid"
      aria-label="Loading content"
      role="status"
    >
      {[1, 2, 3, 4].map((n) => (
        <div className="skeleton-card" key={n}>
          <div className="skeleton-picture" />
          <div className="skeleton-line" />
          <div className="skeleton-line short" />
        </div>
      ))}
      <span className="sr-only">Loading, please wait.</span>
    </div>
  );
}
export function Empty({
  title,
  body,
  href = "/products",
  label = "Browse products",
}: {
  title: string;
  body: string;
  href?: string;
  label?: string;
}) {
  return (
    <section className="empty">
      <span className="eyebrow">A little space for something good</span>
      <h2>{title}</h2>
      <p>{body}</p>
      <Link className="button" href={href}>
        {label}
      </Link>
    </section>
  );
}
export function Heading({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-heading">
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
  );
}
export function Badge({ children }: { children: React.ReactNode }) {
  return <span className="badge">{children}</span>;
}
