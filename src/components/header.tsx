import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { ActiveNav, AuthStatus } from "./nav";
import SearchBox from "./search-box";
export function Header({ search = true }: { search?: boolean }) {
  return (
    <>
      <div className="announcement">
        Made for campus life. Good finds. Local pickup.{" "}
        <Link href="/help/buying">
          How it works <span aria-hidden="true">↗︎</span>
        </Link>
      </div>
      <header className="site-header">
        <div className="container header-main">
          <Link className="brand" href="/">
            <Image
              className="brand-mark"
              src="/images/campusmart-logo.webp"
              alt=""
              width={44}
              height={44}
            />
            campus<span>mart</span>
            <span className="brand-dot" aria-hidden="true">
              ●
            </span>
          </Link>
          {search && (
            <Suspense fallback={<div className="search-placeholder" />}>
              <SearchBox />
            </Suspense>
          )}
          <div className="header-actions">
            <Link className="text-link" href="/register">
              Start selling
            </Link>
            <AuthStatus />
          </div>
        </div>
        <div className="container header-nav">
          <ActiveNav
            links={[
              { href: "/products", label: "Explore all" },
              { href: "/categories/books", label: "Books" },
              { href: "/categories/tech", label: "Tech & gadgets" },
              { href: "/categories/stationery", label: "Stationery" },
              { href: "/categories/home", label: "Room essentials" },
              { href: "/vendors", label: "Our sellers" },
            ]}
          />
          <Link className="help-link" href="/help">
            Need a hand?
          </Link>
        </div>
      </header>
    </>
  );
}
export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Link className="brand" href="/">
            <Image
              className="brand-mark"
              src="/images/campusmart-logo.webp"
              alt=""
              width={44}
              height={44}
            />
            campus<span>mart</span>
            <span className="brand-dot" aria-hidden="true">
              ●
            </span>
          </Link>
          <p>
            A small marketplace.
            <br />A whole campus of possibilities.
          </p>
        </div>
        <div>
          <h2>Find your next favourite</h2>
          <Link href="/products">Explore products</Link>
          <Link href="/vendors">Meet the sellers</Link>
          <Link href="/register">Open your store</Link>
        </div>
        <div>
          <h2>Here to help</h2>
          <Link href="/help">Help centre</Link>
          <Link href="/help/orders/refunds">Orders & refunds</Link>
          <Link href="/help/safety">Safe campus pickup</Link>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>CampusMart · Student marketplace project</span>
        <span>Thoughtful finds, shared locally.</span>
      </div>
    </footer>
  );
}
