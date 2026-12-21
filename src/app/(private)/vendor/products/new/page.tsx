import { requireRole } from "@/lib/auth";
import { Heading } from "@/components/ui";
import { ProductEditor } from "@/components/product-editor";
export default async function New() {
  await requireRole("vendor", "/vendor/products/new");
  return (
    <>
      <Heading title="Make room for a good find.">
        Describe your product honestly and choose a clear photo.
      </Heading>
      <ProductEditor />
    </>
  );
}
