import { requireRole } from "@/lib/auth";
import { Area } from "@/components/area";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("admin", "/admin");
  return (
    <Area
      user={user}
      title="Platform admin"
      links={[
        { href: "/admin", label: "Overview" },
        { href: "/admin/vendors", label: "Vendor approvals" },
        { href: "/admin/reports", label: "Listings & reviews" },
      ]}
    >
      {children}
    </Area>
  );
}
