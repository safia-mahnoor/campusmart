import { notFound } from "next/navigation";
import { getVendor, getVendors } from "@/lib/catalogue";
import { ProductGrid } from "@/components/product-card";
import { Heading } from "@/components/ui";
export async function generateStaticParams() {
  return (await getVendors()).map((v) => ({ slug: v.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getVendor(slug);
  return {
    title: data?.vendor.name ?? "Store not found",
    description: data?.vendor.description,
    openGraph: { images: ["/images/og.png"] },
  };
}
export default async function Store({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getVendor(slug);
  if (!data) notFound();
  return (
    <>
      <Heading eyebrow="Student-run. Campus-approved." title={data.vendor.name}>
        {data.vendor.description}
      </Heading>
      <ProductGrid products={data.products} />
    </>
  );
}
