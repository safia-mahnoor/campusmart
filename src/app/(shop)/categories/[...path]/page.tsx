import { notFound } from "next/navigation";
import Link from "next/link";
import { cachedProducts, getCategories } from "@/lib/catalogue";
import { filtersSchema } from "@/lib/validation";
import { ProductGrid } from "@/components/product-card";
import { Heading } from "@/components/ui";
export async function generateStaticParams() {
  return (await getCategories())
    .filter((c) => !c.parent_id)
    .map((c) => ({ path: c.path.split("/") }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ path: string[] }>;
}) {
  const { path } = await params;
  const category = (await getCategories()).find(
    (c) => c.path === path.join("/"),
  );
  return {
    title: category?.name ?? "Category not found",
    description: `Browse ${category?.name ?? "campus"} finds from student-run stores.`,
    openGraph: { images: ["/images/og.png"] },
  };
}
export default async function CategoryPage({
  params,
}: {
  params: Promise<{ path: string[] }>;
}) {
  const { path } = await params;
  const full = path.join("/");
  const categories = await getCategories();
  const category = categories.find((c) => c.path === full);
  if (!category) notFound();
  const { items } = await cachedProducts(
    filtersSchema.parse({ category: full }),
  );
  return (
    <>
      <Heading eyebrow="A category full of possibilities" title={category.name}>
        Discover your next useful campus find.
      </Heading>
      <nav className="category-links" aria-label="Subcategories">
        {categories
          .filter((c) => c.parent_id === category.id)
          .map((c) => (
            <Link className="pill" href={"/categories/" + c.path} key={c.id}>
              {c.name} →
            </Link>
          ))}
        <Link href={"/products?category=" + full} className="text-link">
          See all with filters →
        </Link>
      </nav>
      <ProductGrid products={items} />
    </>
  );
}
