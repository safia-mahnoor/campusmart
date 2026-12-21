import Link from "next/link";
import { getVendors } from "@/lib/catalogue";
import { Heading } from "@/components/ui";
export const metadata = { title: "Meet the campus sellers" };
export default async function Vendors() {
  const vendors = await getVendors();
  return (
    <>
      <Heading
        eyebrow="Small businesses, familiar faces"
        title="Meet your campus sellers."
      >
        Discover the people making campus life a little more interesting.
      </Heading>
      <div className="vendor-grid">
        {vendors.map((v, i) => (
          <Link className="vendor-card" key={v.id} href={"/vendors/" + v.slug}>
            <div className={"store-avatar cat-" + (i % 6)}>
              {v.name.slice(0, 2).toUpperCase()}
            </div>
            <span className="badge">Approved campus store</span>
            <h2>{v.name}</h2>
            <p>{v.description}</p>
            <strong>{v.product_count} finds · Visit store ↗︎</strong>
          </Link>
        ))}
      </div>
    </>
  );
}
