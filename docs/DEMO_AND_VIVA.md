# Demonstration plan — 5 to 8 minutes

The package includes an actual 5 minute 54 second silent local walkthrough in `docs/evidence/video/CampusMart_Demo.webm`. Review it and add your own narration. It shows the running application and a real concurrent-reservation check; it is not evidence of a public deployment or a student live viva.

Use production mode so caching evidence is real. Record the screen with Windows Snipping Tool screen recording or your usual recorder. Narrate in your own words.

| Time      | Show                                                                       | Explain simply                                                                                                  |
| --------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 0:00–0:40 | Home and mobile layout                                                     | Next.js is the web interface and backend. PostgreSQL keeps the data.                                            |
| 0:40–1:30 | Search/filter, category hierarchy and a vendor store                       | The URL holds filters. Catalogue pages use keyset cursors. Public data is cached for 60 seconds.                |
| 1:30–2:20 | Reserve while signed out, register/login, return to product and view order | Proxy preserves the destination. The server also verifies the session, role, ownership, price and stock.        |
| 2:20–3:10 | Vendor creates/edits a product and uploads an image                        | Server Actions validate fields and image content. Pending vendors need approval.                                |
| 3:10–4:00 | Change a price with Publish now, reopen public page                        | `updateTag` expires public data; the buyer sees the edited price without a redeployment. Record both prices.    |
| 4:00–4:40 | Admin approves/suspends a store and moderates content                      | Role checks are repeated inside every protected operation.                                                      |
| 4:40–5:30 | Terminal: `npm run test:concurrency`                                       | Two requests race for one unit; one gets 201 and the other 409. Retrying the winner returns its existing order. |
| 5:30–6:15 | Health, tests and EXPLAIN evidence                                         | The health route pings the database. Indexes and a joined query reduce work; no timing is invented.             |
| 6:15–7:00 | Build output and report                                                    | Static help, cached public pages, streamed reviews, fresh private records, Lighthouse and bundle evidence.      |

## Short viva explanations

**Server Component:** runs on the server and can read the data layer directly. It keeps database credentials and unnecessary JavaScript out of the browser.

**Client Component:** needed for interaction, state, browser events or polling. Examples here are the search box, quantity picker and live stock badge.

**SSG:** build a page ahead of time. The help articles do not need a database request for each reader.

**ISR:** reuse public cached data and refresh it after a time window or a tag invalidation.

**SSR:** read current data for the requesting user. The account and admin areas must not share personal results through a cache.

**Suspense:** display a fallback while a section is still loading. Product reviews stream separately from the cached product shell.

**Layout versus template:** layouts persist across navigation, keeping the sidebar. A template remounts and can replay a page-entry animation.

**Server Action versus Route Handler:** forms call Actions for validated mutations. Route Handlers expose HTTP endpoints for stock, suggestions, health and webhooks.

**Atomic reservation:** a database transaction updates stock only if enough remains, then creates the order. A losing request cannot create an extra order.

**Idempotency key:** retrying the same buyer/request pair returns the first accepted order instead of reserving again.

**N+1:** fetching a list and then separately querying each item creates many database round trips. The catalogue uses joins/lateral aggregates in one query.

**Keyset pagination:** ask for items after the previous last item using an indexed ordering key. Do not scan and discard every earlier row as OFFSET does.

**Why middleware is insufficient:** a request can call an Action or API directly. Each server operation must check access for itself.

**Why a missing private order is 404:** it does not reveal whether another buyer’s order exists. Proxy checks before streaming, and the page repeats its ownership query.

**Money:** the database keeps integer minor units. Decimal division happens only when displaying a price.

**AI assistance:** substantial generated work must be declared. Review the code, make your own changes and explain the actual implementation rather than memorising claims.
