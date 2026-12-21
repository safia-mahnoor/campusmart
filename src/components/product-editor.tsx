import { getCategories } from "@/lib/catalogue";
import { ActionForm, UploadInput } from "./forms";
import { saveProductAction } from "@/actions";
export async function ProductEditor({
  product,
}: {
  product?: {
    id: string;
    title: string;
    description: string;
    category_id: string;
    price_cents: number;
    stock: number;
    status: string;
  };
}) {
  const categories = await getCategories();
  return (
    <div className="panel product-editor">
      <ActionForm
        action={saveProductAction}
        prepareImages
        label={product ? "Save product" : "Create product"}
      >
        {product && <input type="hidden" name="id" value={product.id} />}
        <div className="form-grid">
          <label className="wide">
            Product title
            <input
              name="title"
              required
              minLength={3}
              maxLength={140}
              defaultValue={product?.title}
            />
          </label>
          <label className="wide">
            Description
            <textarea
              name="description"
              required
              minLength={10}
              maxLength={3000}
              defaultValue={product?.description}
            />
          </label>
          <label>
            Category
            <select
              name="categoryId"
              required
              defaultValue={product?.category_id ?? categories[0]?.id}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Price (PKR)
            <input
              name="price"
              type="number"
              min="0.01"
              max="1000000"
              step="0.01"
              required
              defaultValue={
                product ? (product.price_cents / 100).toFixed(2) : ""
              }
            />
          </label>
          <label>
            Stock
            <input
              name="stock"
              type="number"
              min={0}
              max={100000}
              required
              defaultValue={product?.stock ?? 1}
            />
          </label>
          <label>
            Listing status
            <select name="status" defaultValue={product?.status ?? "draft"}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </label>
          <div className="wide">
            <UploadInput />
          </div>
          <label className="checkbox wide">
            <input type="checkbox" name="publishNow" />
            Publish now: immediately refresh the public catalogue and product
            page.
          </label>
        </div>
      </ActionForm>
    </div>
  );
}
