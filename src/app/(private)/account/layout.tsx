import { requireRole } from "@/lib/auth";
import { Area } from "@/components/area";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("buyer", "/account");
  return (
    <Area
      user={user}
      title="My campus space"
      links={[
        { href: "/account", label: "Overview" },
        { href: "/account/orders", label: "My orders" },
        { href: "/account/wishlist", label: "Wishlist" },
      ]}
    >
      {children}
    </Area>
  );
}
