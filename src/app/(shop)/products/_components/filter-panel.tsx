"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { filtersSchema } from "@/lib/validation";
import { useState } from "react";
export default function FilterPanel({
  categories,
}: {
  categories: { path: string; name: string }[];
}) {
  const router = useRouter();
  const search = useSearchParams();
  const [error, setError] = useState("");
  return (
    <form
      className="filter-panel"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const fields = Object.fromEntries(form);
        if (fields.min === "") delete fields.min;
        if (fields.max === "") delete fields.max;
        const parsed = filtersSchema.safeParse(fields);
        if (!parsed.success) {
          setError(parsed.error.issues[0].message);
          return;
        }
        const params = new URLSearchParams(search.toString());
        for (const name of ["category", "min", "max", "sort"]) {
          const value = String(form.get(name) ?? "");
          if (value) params.set(name, value);
          else params.delete(name);
        }
        params.delete("cursor");
        params.delete("page");
        setError("");
        router.replace("/products?" + params);
      }}
    >
      <label>
        Category
        <select name="category" defaultValue={search.get("category") ?? ""}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.path} value={c.path}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Min price (PKR)
        <input
          name="min"
          type="number"
          min={0}
          max={1000000}
          step="0.01"
          defaultValue={search.get("min") ?? ""}
        />
      </label>
      <label>
        Max price (PKR)
        <input
          name="max"
          type="number"
          min={0}
          max={1000000}
          step="0.01"
          defaultValue={search.get("max") ?? ""}
        />
      </label>
      <label>
        Sort by
        <select name="sort" defaultValue={search.get("sort") ?? "newest"}>
          <option value="newest">Newest finds</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
      </label>
      <button className="button" type="submit">
        Apply filters
      </button>
      <p role="alert" className="form-error">
        {error}
      </p>
    </form>
  );
}
