"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
export function ActiveNav({
  links,
  className = "nav-links",
}: {
  links: { href: string; label: string }[];
  className?: string;
}) {
  const path = usePathname();
  return (
    <nav
      className={className}
      aria-label={
        className === "sidebar-links" ? "Area navigation" : "Main navigation"
      }
    >
      {links.map((x) => {
        const active =
          path === x.href || (x.href !== "/" && path.startsWith(x.href + "/"));
        return (
          <Link
            key={x.href}
            href={x.href}
            aria-current={active ? "page" : undefined}
            className={active ? "active" : ""}
          >
            {x.label}
          </Link>
        );
      })}
    </nav>
  );
}
export function AuthStatus() {
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/session", { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((x) => setUser(x?.user ?? null))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const href =
    user?.role === "vendor"
      ? "/vendor/dashboard"
      : user?.role === "admin"
        ? "/admin"
        : "/account";
  return user ? (
    <Link className="button small secondary" href={href}>
      {user.name.split(" ")[0]}’s space
    </Link>
  ) : (
    <Link className="button small" href="/login">
      Sign in <span aria-hidden="true">↗︎</span>
    </Link>
  );
}
