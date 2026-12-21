"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
const FilterPanel = dynamic(() => import("./filter-panel"), {
  loading: () => <p>Opening filters…</p>,
});
export default function FilterToggle({
  categories,
}: {
  categories: { path: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="button secondary"
        aria-expanded={open}
        aria-controls="catalogue-filters"
        onClick={() => setOpen((x) => !x)}
      >
        ☷ {open ? "Hide filters" : "Filter & sort"}
      </button>
      {open && (
        <div id="catalogue-filters">
          <FilterPanel categories={categories} />
        </div>
      )}
    </>
  );
}
