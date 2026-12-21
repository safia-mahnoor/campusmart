import { requireRole } from "@/lib/auth";
import { query, sql } from "@/db";
import { Heading } from "@/components/ui";
import { ActionForm } from "@/components/forms";
import { moderateVendorAction } from "@/actions";
import type { Vendor } from "@/lib/types";
export default async function VendorModeration() {
  await requireRole("admin", "/admin/vendors");
  const vendors = await query<Vendor & Record<string, unknown>>(
    sql`SELECT * FROM vendors ORDER BY CASE status WHEN 'pending' THEN 0 WHEN 'suspended' THEN 1 ELSE 2 END,name LIMIT 200`,
  );
  return (
    <>
      <Heading title="A trusted campus community.">
        Approve and suspend stores. Public pages hide unapproved or suspended
        listings.
      </Heading>
      <div className="data-table">
        <table>
          <thead>
            <tr>
              <th>Store</th>
              <th>Status</th>
              <th>Moderate</th>
            </tr>
          </thead>
          <tbody>
            {vendors.map((v) => (
              <tr key={v.id}>
                <td>
                  <h2>{v.name}</h2>
                  {v.slug}
                </td>
                <td>
                  <span className="badge">{v.status}</span>
                </td>
                <td>
                  <ActionForm action={moderateVendorAction} label="Apply">
                    <input type="hidden" name="vendorId" value={v.id} />
                    <label>
                      <span className="sr-only">Vendor status</span>
                      <select
                        name="status"
                        defaultValue={
                          v.status === "suspended" ? "approved" : "suspended"
                        }
                      >
                        <option value="approved">Approve</option>
                        <option value="suspended">Suspend</option>
                      </select>
                    </label>
                  </ActionForm>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
