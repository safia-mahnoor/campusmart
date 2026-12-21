import Link from "next/link";
import Image from "next/image";
import { cachedProducts, getCategories } from "@/lib/catalogue";
import { filtersSchema } from "@/lib/validation";
import { ProductGrid } from "@/components/product-card";
export default async function Home() {
  const [{ items }, categories] = await Promise.all([
    cachedProducts(filtersSchema.parse({})),
    getCategories(),
  ]);
  return (
    <>
      <section className="container hero">
        <div className="hero-copy">
          <span className="pill">A marketplace for your campus</span>
          <h1>
            Good finds.
            <br />
            Great people.
            <br />
            <em>Right here.</em>
          </h1>
          <p>
            From your next semester’s books to your room’s missing piece.
            Discover useful things from student-run stores, just a walk away.
          </p>
          <div className="hero-actions">
            <Link className="button" href="/products">
              Explore the marketplace <span aria-hidden="true">↗︎</span>
            </Link>
            <Link className="text-link" href="/register">
              Have something to sell?
            </Link>
          </div>
          <div className="hero-proof">
            <span className="avatars" aria-hidden="true">
              <i>AM</i>
              <i>SK</i>
              <i>EY</i>
            </span>
            <span>
              A community of 500+ campus members
              <br />
              <strong>Find it. Reserve it. Pick it up.</strong>
            </span>
          </div>
        </div>
        <div className="hero-art">
          <Image
            src="/images/campusmart-cover.webp"
            alt="Books, a backpack, laptop, headphones and stationery on a sunlit desk"
            fill
            sizes="(max-width:760px) 90vw,550px"
            priority
          />
          <div className="hero-sticker">
            Small prices.
            <br />
            Big possibilities. ✦
          </div>
          <span className="hero-art-label">PASS IT ON. MAKE IT YOURS.</span>
        </div>
      </section>
      <section className="trust-strip">
        <div className="container">
          <span>✧ Student-run stores</span>
          <span>↗︎ Easy campus pickup</span>
          <span>♡ More reuse. Less waste.</span>
          <span>✓ Reserve before you go</span>
        </div>
      </section>
      <section className="container section">
        <div className="section-title">
          <div>
            <span className="eyebrow">A little bit of everything</span>
            <h2>What are you looking for?</h2>
          </div>
          <Link className="text-link" href="/products">
            See all finds ↗︎
          </Link>
        </div>
        <div className="category-grid">
          {categories
            .filter((c) => !c.parent_id)
            .map((c, i) => (
              <Link
                className={"category-tile cat-" + i}
                href={"/categories/" + c.path}
                key={c.id}
              >
                <span aria-hidden="true">
                  {
                    (
                      {
                        books: "▤",
                        tech: "⌁",
                        stationery: "✎",
                        fashion: "♧",
                        home: "⌂",
                        services: "✦",
                      } as Record<string, string>
                    )[c.path]
                  }
                </span>
                <strong>{c.name}</strong>
                <span aria-hidden="true">↗︎</span>
              </Link>
            ))}
        </div>
      </section>
      <section className="container section">
        <div className="section-title">
          <div>
            <span className="eyebrow">Fresh on the noticeboard</span>
            <h2>Your next good find</h2>
          </div>
          <Link className="text-link" href="/products">
            Browse the marketplace ↗︎
          </Link>
        </div>
        <ProductGrid products={items.slice(0, 8)} />
      </section>
      <section className="container seller-banner">
        <div>
          <span className="eyebrow">Something to share?</span>
          <h2>
            Your little store.
            <br />A whole campus of customers.
          </h2>
          <p>
            Give your pre-loved finds, handmade goods or student services a
            place to shine.
          </p>
          <Link className="button" href="/register">
            Open your store ↗︎
          </Link>
        </div>
        <div className="banner-art" aria-hidden="true">
          good
          <br />
          <em>things</em>
          <br />
          go around ✦
        </div>
      </section>
    </>
  );
}
