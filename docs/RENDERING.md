# Rendering, routing and component boundaries

Next.js 16 Cache Components is enabled. A prerendered public shell can contain live server-rendered holes. Build symbols are evidence: `○` static, `◐` partial prerender, `ƒ` request-time handler.

| Route                                 | Implemented strategy and reason                                                                                                                                                                                                                                                                     |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/help/[[...slug]]`                   | **SSG**: index and every help article are enumerated by `generateStaticParams`. Content is bundled with the app, so it is fast, indexable and has no runtime database cost. Unknown articles call `notFound()`.                                                                                     |
| `/`                                   | **60-second ISR data cache**: featured products/categories are public and shared. A short refresh window gives inexpensive requests while keeping the noticeboard reasonably current; product tags also allow immediate updates.                                                                    |
| `/vendors/[slug]`                     | **60-second ISR**: approved store data and product previews are shared public data, with vendor/product tags. Fifty seed stores are built ahead of time; new valid stores render on demand.                                                                                                         |
| `/products`                           | **ISR data + on-demand tags inside a request-aware shell**: the query string determines filters/cursors. Under Next.js 16 it is a partial prerender (`◐`), not a claim that every possible query URL is one SSG file. Results are cached by validated filters for 60 seconds and tagged `products`. |
| `/products/[id]`                      | **ISR shell + streamed SSR reviews**: product details and images use 60-second tagged caches. Twelve initial product IDs are prebuilt; the uncached reviews component calls `connection()` inside Suspense so the shell does not wait for it.                                                       |
| `/categories/[...path]`               | **ISR**: top-level categories are prebuilt, deeper valid paths render on first request. The full hierarchy is validated against stored category paths, with cached public product data.                                                                                                             |
| `/account/*`, `/vendor/*`, `/admin/*` | **Fresh, personalised SSR data**: sessions and ownership are read on each request, never inside `use cache`. Next may prerender a generic loading/layout shell, but private records are not shared or cached between users.                                                                         |
| Live stock badge                      | **CSR**: a small Client Component polls the uncached stock endpoint every five seconds. The main product page remains cached, and reservation always checks stock again in PostgreSQL.                                                                                                              |

## Route organisation

Four route groups: `(marketing)`, `(shop)`, `(auth)`, `(private)`. The generated `APP_TREE.txt` lists every route. Parentheses group files without changing the URL. `_components` is a private route-specific folder, not a URL.

- Dynamic: `/products/[id]`, `/vendors/[slug]`, order detail and edit routes.
- Catch-all: `/categories/[...path]` handles `books/engineering/mechanics`.
- Optional catch-all: `/help/[[...slug]]` handles both the help index and nested articles.
- Root layout: HTML/body, next/font local font, metadata title template.
- Shop layout: shared header/search/footer. Account, vendor and admin layouts keep their sidebars mounted.
- Shop template: a new wrapper on navigation replays an enter animation. Layout state persists, so a layout would not reliably replay it.
- Each major segment has skeleton loading, retryable error and missing-resource files; global-error handles root failure.

## Small Client Components

| Component                  | Why `use client` is needed                                                                              |
| -------------------------- | ------------------------------------------------------------------------------------------------------- |
| ActiveNav                  | `usePathname` and active-link state.                                                                    |
| AuthStatus                 | Requests the current session after hydration, keeping static help pages free from server cookie reads.  |
| SearchBox                  | Debounce, suggestions, `useRouter.replace` and query-string hooks.                                      |
| FilterToggle / FilterPanel | Opens a drawer; dynamically loads interactive controls and client-side Zod validation only when needed. |
| ActionForm / UploadInput   | `useActionState`, pending/error state, native file validation.                                          |
| ReserveForm                | Quantity picker, stable per-attempt idempotency key and pending state.                                  |
| WishlistButton             | Calls a protected action and displays saved/removed feedback.                                           |
| ImageGallery               | Switches the active product image.                                                                      |
| StockBadge                 | Periodic fresh stock requests and live status.                                                          |
| AuthForm                   | Account-type selection and interactive server-action forms.                                             |
| ErrorView / global-error   | Retry callbacks.                                                                                        |

Pages and layouts remain Server Components. Server Components query Drizzle/PostgreSQL directly, rather than fetching their own JSON handlers. The client search suggestions, stock polling and session badge deliberately use Route Handlers because they execute in the browser.

## Redirects versus rewrite

`/shop/:id` permanently redirects (308) to the canonical product URL. `/old-help/:path*` temporarily redirects to the new help route. The browser should see those new canonical locations. `/s/:slug` rewrites to `/vendors/:slug`, serving the same store while keeping the short URL visible.

The App Router uses nested layouts, Server Components, Actions and colocated route handlers. The older Pages Router centres pages under `pages/` and its traditional data hooks. This project does not mix the two routers.
