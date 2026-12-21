import { requireRole } from "@/lib/auth";
import { Area } from "@/components/area";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("vendor", "/vendor");
  return (
    <Area
      user={user}
      title="My little store"
      links={[
        { href: "/vendor/dashboard", label: "Dashboard" },
        { href: "/vendor/products", label: "Products" },
        { href: "/vendor/products/new", label: "Add a product" },
        { href: "/vendor/orders", label: "Incoming orders" },
      ]}
    >
      {children}
    </Area>
  );
}
