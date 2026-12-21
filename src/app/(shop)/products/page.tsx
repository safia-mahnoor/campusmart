import { Suspense } from "react";
import Link from "next/link";
import { ZodError } from "zod";
import { cachedProducts, getCategories, parseFilters } from "@/lib/catalogue";
import { ProductGrid } from "@/components/product-card";
import { Heading, Skeleton, Empty } from "@/components/ui";
import FilterToggle from "./_components/filter-toggle";
import { AppError } from "@/lib/types";
export const metadata = {
  title: "Explore campus finds",
  description:
    "Search and reserve books, gadgets, student services and room essentials from campus sellers.",
};
type Params = Promise<Record<string, string | string[] | undefined>>;
async function loadResults(searchParams: Params) {
  try {
    const raw = await searchParams;
    const filters = parseFilters(raw);
    const [{ items, nextCursor }, categories] = await Promise.all([
      cachedProducts(filters),
      getCategories(),
    ]);
    const next = new URLSearchParams(
      Object.entries(raw).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    );
    if (nextCursor) {
      next.set("cursor", nextCursor);
      next.set("page", String(filters.page + 1));
    }
    return { filters, items, nextCursor, categories, next };
  } catch (error) {
    if (error instanceof ZodError || error instanceof AppError)
      return {
        error:
          error instanceof AppError ? error.message : error.issues[0].message,
      };
    throw error;
  }
}
async function Results({ searchParams }: { searchParams: Params }) {
  const result = await loadResults(searchParams);
  if ("error" in result)
    return (
      <div role="alert" className="notice">
        {result.error}
        <Link href="/products"> Reset search</Link>
      </div>
    );
  const { filters, items, nextCursor, categories, next } = result;
  return (
    <>
      <div className="catalogue-toolbar">
        <span>
          {filters.q
            ? `Results for “${filters.q}”`
            : "Thoughtful finds from your campus"}{" "}
          · Page {filters.page}
        </span>
        <Suspense fallback={null}>
          <FilterToggle categories={categories} />
        </Suspense>
      </div>
      {items.length ? (
        <ProductGrid products={items} />
      ) : (
        <Empty
          title="No finds this time"
          body="Try a different search or loosen the filters."
        />
      )}
      <nav className="pagination" aria-label="Catalogue pages">
        <Link className="button secondary" href="/products">
          First page
        </Link>
        {nextCursor && (
          <Link className="button" href={"/products?" + next}>
            Next page →
          </Link>
        )}
      </nav>
    </>
  );
}
export default function Catalogue({ searchParams }: { searchParams: Params }) {
  return (
    <>
      <Heading
        eyebrow="The campus noticeboard, upgraded"
        title="Find your next favourite."
      >
        Useful things. Fair prices. A familiar place to pick them up.
      </Heading>
      <Suspense fallback={<Skeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </>
  );
}
