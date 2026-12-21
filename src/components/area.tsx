import { ActiveNav } from "./nav";
import { logoutAction } from "@/actions";
import type { Session } from "@/lib/types";
export function Area({
  user,
  title,
  links,
  children,
}: {
  user: Session;
  title: string;
  links: { href: string; label: string }[];
  children: React.ReactNode;
}) {
  return (
    <div className="area-shell">
      <aside className="sidebar">
        <span className="eyebrow">{user.role} space</span>
        <h2>{title}</h2>
        <p>{user.name}</p>
        <ActiveNav className="sidebar-links" links={links} />
        <form action={logoutAction}>
          <button className="button secondary small" type="submit">
            Sign out
          </button>
        </form>
      </aside>
      <div className="area-content">{children}</div>
    </div>
  );
}
export function Stats({
  items,
}: {
  items: { label: string; value: string | number }[];
}) {
  return (
    <div className="stats-grid">
      {items.map((x) => (
        <div className="stat" key={x.label}>
          <span>{x.label}</span>
          <strong>{x.value}</strong>
        </div>
      ))}
    </div>
  );
}
