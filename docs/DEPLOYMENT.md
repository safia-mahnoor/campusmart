# Production deployment

No public URL or hosting account is fabricated in this package. Local execution and build/test evidence are supplied; the team must deploy using its own authorised hosting account and record its actual URL here and in the report.

## Recommended complete deployment: Docker host with persistent storage

1. Provision a production PostgreSQL database. Use a production-only account and TLS. Run `npm run db:migrate` with that connection, not the local demo setup/seed.
2. Set the production variables listed below in the host’s secret/environment settings.
3. Build the provided Dockerfile using a BuildKit database secret. Its static generation needs a reachable database while building:

```powershell
$env:DATABASE_URL = "YOUR_PRODUCTION_DATABASE_URL"
docker build --secret id=database_url,env=DATABASE_URL --build-arg NEXT_PUBLIC_SITE_URL=https://YOUR_REAL_HOST -t campusmart .
```

4. Supply runtime values securely (an uncommitted `.env.production` or your hosting secret manager). Mount a persistent uploads volume and put HTTPS in front of the container:

```powershell
docker run -d --name campusmart-web --env-file .env.production -p 3000:3000 -v campusmart_uploads:/app/data/uploads campusmart
```

The Dockerfile builds Linux dependencies inside the container. Do not copy Windows `node_modules` or a Windows `.next` output into a Linux deployment.

## Environment-variable inventory — no real secrets

| Variable               | Purpose                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------ |
| `DATABASE_URL`         | Reachable PostgreSQL connection; use a provider’s pooled URL for serverless.         |
| `NEXT_PUBLIC_SITE_URL` | The real public HTTPS origin, set before build and at runtime. This value is public. |
| `SESSION_SECRET`       | A unique random secret of at least 32 characters, kept server-side.                  |
| `REVALIDATE_SECRET`    | A separate random secret for the revalidation endpoint.                              |
| `UPLOAD_DIR`           | Persistent uploads directory, e.g. `/app/data/uploads`.                              |
| `DB_POOL_MAX`          | Bound the pool; start with 2 for serverless or 5 for a single host.                  |
| `SLOW_QUERY_MS`        | Threshold for structured slow-query logging; default 100.                            |

Generate secrets using an established random generator, for example `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`. Do not use the demonstration secrets or accounts on production.

Vercel/Netlify can build the Next application using the supplied scripts and a hosted database, but their ephemeral filesystem **does not satisfy persistent image uploads**. Add an object-storage adapter before claiming a complete deployment there. A Docker host with a volume uses the current upload implementation unchanged.

## Production acceptance checklist

- Record the public URL, database provider and deployment date.
- HTTPS is active; the session cookie shows HttpOnly, Secure and SameSite=Lax.
- Verify `/api/health` against the production database.
- Load a public product, edit its price as its vendor, and use Publish now. Verify the public catalogue, product page and vendor store immediately show it.
- Repeat with a normal save and observe the configured 60-second public cache behaviour.
- Confirm another buyer’s order URL returns **HTTP 404**, not personal data.
- Run the temporary-fixture concurrency script only against an authorised test deployment/database.
- Restart the container and confirm uploaded images and database records persist.
- If scaling to several containers, configure shared Next cache storage or use hosting-managed ISR.
- Set backups, secret rotation, log retention and application monitoring. Save screenshots/logs from this actual deployment; local evidence is not production evidence.

## Repository delivery

The project has no connection to a student’s GitHub account. Create a private repository using the team’s account, add the remote and push the team’s reviewed code. Use real authors and genuine incremental contributions; do not relabel the generated scaffold’s commits as student work.
