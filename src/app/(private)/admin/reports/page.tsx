import { requireRole } from "@/lib/auth";
import { query, sql } from "@/db";
import { Heading } from "@/components/ui";
import { ActionForm } from "@/components/forms";
import { moderateListingAction, moderateReviewAction } from "@/actions";
export default async function Reports({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireRole("admin", "/admin/reports");
  const { q = "" } = await searchParams;
  const text = q.slice(0, 100);
  const [products, reviews] = await Promise.all([
    query<
      { id: string; title: string; status: string } & Record<string, unknown>
    >(
      sql`SELECT id,title,status FROM products WHERE deleted_at IS NULL AND title ILIKE ${"%" + text + "%"} ORDER BY created_at DESC LIMIT 30`,
    ),
    query<
      { id: string; body: string; rating: number } & Record<string, unknown>
    >(
      sql`SELECT id,body,rating FROM reviews ORDER BY created_at DESC LIMIT 30`,
    ),
  ]);
  return (
    <>
      <Heading title="A little care for every listing.">
        Content moderation and recent reviews. All actions are logged.
      </Heading>
      <section className="panel">
        <h2>Listings</h2>
        <form>
          <label>
            Find a listing
            <input name="q" maxLength={100} defaultValue={q} />
          </label>
          <button className="button small">Search</button>
        </form>
        <div className="data-table">
          <table>
            <thead>
              <tr>
                <th>Listing</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {products.map((x) => (
                <tr key={x.id}>
                  <td>
                    {x.title}
                    <br />
                    <span className="badge">{x.status}</span>
                  </td>
                  <td>
                    <ActionForm
                      action={moderateListingAction}
                      label="Remove listing"
                    >
                      <input type="hidden" name="productId" value={x.id} />
                    </ActionForm>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <h2>Recent reviews</h2>
        <div className="data-table">
          <table>
            <thead>
              <tr>
                <th>Review</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((x) => (
                <tr key={x.id}>
                  <td>
                    {x.rating} stars · {x.body}
                  </td>
                  <td>
                    <ActionForm
                      action={moderateReviewAction}
                      label="Remove review"
                    >
                      <input type="hidden" name="reviewId" value={x.id} />
                    </ActionForm>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
