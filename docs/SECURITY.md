# Security and correctness

- Passwords use bcrypt cost 12. Registration rejects more than 72 UTF-8 bytes so bcrypt does not silently truncate long passwords.
- The cookie is HTTP-only, SameSite=Lax, expires after 24 hours, and is Secure when the configured site URL is HTTPS. HTTP is only the local development default. Production must use HTTPS.
- A signed JWT references a database session. Every protected operation rechecks session validity and the current database role, so removing a session revokes it even while its JWT has time remaining.
- Proxy provides the early login redirect, with a validated relative `next` path after login. Protected pages, Actions and Handlers repeat role and ownership checks. Private order routes also check ownership before streaming, to return a real HTTP 404 instead of a 200 shell followed by a streamed not-found marker.
- No user can register as admin. Newly registered vendor stores are pending and require approval.
- SQL values use Drizzle SQL parameters or pg parameters. The small benchmark DDL list is a fixed internal allowlist, never user input.
- Login attempts are counted atomically in PostgreSQL by a hash of the normalised email. More than six attempts in 15 minutes are rejected. The UI gives a generic invalid-login message.
- Server Actions use Next.js origin/CSRF protections. The additional reservation JSON endpoint requires an allowed same-origin Origin header and a valid session.
- Validation runs on the server; forms also use native client constraints, upload checks and Zod in the filter drawer. Never trust client prices, stock, role or ownership.
- Reservation locks the approved vendor and conditionally updates product stock inside a transaction. It saves the order and line item with the database price. A failed condition returns 409; no negative stock or second last-unit order is committed.
- A unique buyer/request key and transaction advisory lock make retrying an accepted reservation return the original order. Cancellation locks the order and restores stock once; final states cannot be reopened.
- Reviews require a completed order for that product by the signed-in buyer. The product/user uniqueness constraint prevents duplicate reviews.
- Images are limited to five files of at most 5 MB each. sharp decodes and re-encodes allowed PNG/JPEG/WebP content, limits decoded pixels, strips embedded metadata and stores random WebP names. Upload serving accepts only generated filename shapes; path traversal and SVG scripts are rejected.
- Public queries require published, undeleted products from approved vendors. Personalised records never enter shared cache functions. Server-only files and non-public environment variables stay outside client bundles.
- React escapes text; the JSON-LD serialiser escapes `<`. No raw review HTML is rendered.
- API failures consistently use `{ "error": { "code": "...", "message": "..." } }` with appropriate 400/401/403/404/409/503 status codes.

## Scope and production limitations

This is an academic single-store-per-order reservation system, not a payment or shipping platform. `orders.vendor_id` and `request_id`, sessions, audit logs, soft deletion and login-attempt records extend the suggested model for ownership, retries and accountability.

The local uploads directory must be a persistent volume on a Docker host. Vercel/other ephemeral hosts require an object-storage adapter; never rely on temporary serverless files for lasting uploads. Multi-instance Next caching needs an appropriate shared cache handler or hosting-managed ISR. All demo credentials/data must be replaced for production. Further production work includes email verification, password recovery, session cleanup, image garbage collection, abuse reporting workflows and operational backups.
