"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
export default function SearchBox() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [value, setValue] = useState(params.get("q") ?? "");
  const [suggestions, setSuggestions] = useState<
    { id: string; title: string }[]
  >([]);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      if (pathname === "/products" && value !== (params.get("q") ?? "")) {
        const next = new URLSearchParams(params.toString());
        if (value) next.set("q", value);
        else next.delete("q");
        next.delete("cursor");
        next.delete("page");
        router.replace("/products?" + next, { scroll: false });
      }
      if (value.length >= 2)
        fetch("/api/products?q=" + encodeURIComponent(value), {
          signal: controller.signal,
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => setSuggestions(data?.data ?? []))
          .catch(() => {});
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, params, pathname, router]);
  return (
    <div className="search-wrap">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setFocused(false);
          router.push("/products?q=" + encodeURIComponent(value));
        }}
      >
        <label className="sr-only" htmlFor="global-search">
          Search campus products
        </label>
        <span className="search-icon" aria-hidden="true">
          ⌕
        </span>
        <input
          id="global-search"
          type="search"
          maxLength={100}
          placeholder="Search books, tech, little essentials…"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={() => setFocused(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setFocused(false);
          }}
        />
        <button aria-label="Search products" type="submit">
          Search
        </button>
      </form>
      {focused && value.length >= 2 && suggestions.length > 0 && (
        <ul className="suggestions" aria-label="Search suggestions">
          {suggestions.slice(0, 5).map((x) => (
            <li key={x.id}>
              <Link
                href={"/products/" + x.id}
                onClick={() => setFocused(false)}
              >
                {x.title}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
