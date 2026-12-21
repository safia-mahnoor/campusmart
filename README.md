# CampusMart — AWT semester project

A full-stack campus marketplace built with **Next.js 16 App Router, TypeScript, React and PostgreSQL**. Visitors browse products; buyers reserve and review them; vendors run stores; administrators approve stores and moderate content.

## Run on your Windows computer

Your Node.js **v24.11.1** is compatible. You also need VS Code, an internet connection for the first npm install, and Docker Desktop with its engine running.

1. Extract this ZIP. Open the **campusmart** folder in VS Code. Make sure `package.json` appears in the Explorer.
2. Open **Terminal → New Terminal**. Run these commands one at a time:

```powershell
node -v
npm.cmd ci
npm.cmd run setup
npm.cmd run dev
```

3. Open **http://localhost:3000**. Leave the terminal and Docker Desktop running.

You can also double-click `START_WINDOWS.cmd`. It installs dependencies, runs setup, and starts the development server.

| Command               | What it does                                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------------- |
| `npm.cmd ci`          | Installs the exact dependencies from the lockfile.                                                            |
| `npm.cmd run setup`   | Creates `.env.local` and random secrets, starts PostgreSQL, applies migrations, and seeds demonstration data. |
| `npm.cmd run dev`     | Starts the development website. Press Ctrl+C to stop it.                                                      |
| `npm.cmd run doctor`  | Checks Node, local configuration, the database and seed counts.                                               |
| `npm.cmd run db:up`   | Starts only PostgreSQL.                                                                                       |
| `npm.cmd run db:down` | Stops PostgreSQL without deleting its saved volume.                                                           |

PostgreSQL uses **55433**, separate from the earlier EduManage database on 55432. Kafka is not used in this project. Do not copy files into an existing EduManage folder.

### Local demonstration accounts

| Role   | Email                    | Password       |
| ------ | ------------------------ | -------------- |
| Buyer  | `buyer@campusmart.test`  | `Campus12345!` |
| Vendor | `vendor@campusmart.test` | `Campus12345!` |
| Admin  | `admin@campusmart.test`  | `Campus12345!` |

These are deliberately public **local demo accounts**. Do not expose them on a real production service. New users register with their own passwords; newly registered vendors await admin approval.

The seed creates **500 users, 50 approved vendors, 2,000 products and 5,000 historical demonstration orders**. Names, listings, reviews and illustrations are synthetic. Seeded history is sample data, not real transactions. Re-running the seed after successful setup leaves existing application data intact.

## Test the main flows

1. Search for `second-hand calculus textbook`, or open Books → Engineering → Mechanics.
2. Press **Reserve item** while signed out. Sign in or register; you return to that product.
3. Reserve an available item and open **My orders**. Stock changes without a page reload.
4. Sign in as the vendor. Edit an owned product, tick **Publish now**, and save. Reopen its public page to see the new price.
5. Register a new vendor. Sign in as admin to approve it under **Vendor approvals**.
6. A vendor confirms and completes an order. Its buyer can then post one review for that product.

Prices are saved as integer minor units (`price_cents`, representing PKR paisa), never floating-point database money. Payment is arranged off-platform during pickup; no payment gateway is claimed.

## Production mode and caching

Development mode is for editing. Check ISR and caching using a production build:

```powershell
# Stop the development server first with Ctrl+C.
npm.cmd run build
npm.cmd start
```

Public cached data revalidates every 60 seconds. The normal product save uses stale-while-revalidate; **Publish now** expires tags immediately. Private account/vendor/admin data is always read at request time. Product reviews stream behind Suspense while the cached shell appears first. Help topics are generated during the build.

## Verification commands

Keep the production server running in one terminal. Open a second terminal **in the same project folder**:

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run test:integration
npm.cmd run test:concurrency
```

Browser tests need a one-time browser download:

```powershell
npx.cmd playwright install chromium
npm.cmd run test:e2e
```

Optional evidence commands:

```powershell
npm.cmd run benchmark
npm.cmd run lighthouse -- --label=after
npm.cmd run screenshots
```

`npm.cmd run analyze` builds an eager-filter baseline, records bundle analysis, restores the final lazy-loaded source in a `finally` block, and builds the final version. **Stop the running Next.js server before analysis**, then restart after it finishes. The command never changes database records.

Tests use temporary product/session fixtures and clean them up. Run them against this local demonstration database, not a live customer database. The benchmark temporarily changes indexes inside one rolled-back transaction. Exact measured evidence and verification status are in `docs/evidence` and `docs/VERIFICATION.md`.

## Important files

Start with **[docs/FILE_GUIDE.md](docs/FILE_GUIDE.md)** for a simple explanation of the folder and each main function. Other guides:

- `docs/REQUIREMENTS.md`: every M1–M4 requirement mapped to its code/evidence.
- `docs/RENDERING.md`: rendering strategies, route groups, layouts, templates and client boundaries.
- `docs/SECURITY.md`: authentication, ownership, sessions, uploads and concurrency.
- `docs/DEPLOYMENT.md`: production configuration and hosting steps.
- `docs/evidence/video/CampusMart_Demo.webm`: actual 5 minute 54 second silent browser demonstration; add your own narration.
- `docs/DEMO_AND_VIVA.md`: a 5–8 minute demonstration plan and simple viva explanations.
- `docs/CONTRIBUTIONS.md`: record the team’s real contributions and AI assistance.
- `docs/CampusMart_Technical_Report.pdf`: the technical report; measured results are distinguished from outstanding external delivery steps.

## Common Windows problems

| Problem                                  | Clear fix                                                                                                                                              |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `node` or `npm` not recognized           | Confirm Node is on Windows PATH, then close and reopen VS Code. Node does not belong inside the project folder.                                        |
| Cannot find `package.json`               | You are in the wrong terminal folder. Run `dir package.json`; use `cd campusmart` if needed.                                                           |
| Docker engine / named-pipe error         | Open Docker Desktop and wait for **Engine running**, then retry setup.                                                                                 |
| Port 55433 already in use                | Use another host port in `compose.yaml` and the same port in `.env.local`’s database URL. Do not stop unrelated databases.                             |
| Port 3000 busy                           | Stop another development server, or use `npm.cmd run dev -- --port 3002` and change `NEXT_PUBLIC_SITE_URL` in `.env.local` to `http://localhost:3002`. |
| Database does not exist / tables missing | Run `npm.cmd run setup`, then `npm.cmd run doctor`.                                                                                                    |
| Vendor cannot publish                    | Admin must approve that vendor. Pending stores may save drafts.                                                                                        |
| Product edit returns 404                 | The product belongs to a different vendor, was removed, or its ID is invalid.                                                                          |
| Review rejected                          | The signed-in buyer needs a completed order for the product and may post only one review.                                                              |
| No immediate public price change         | Tick **Publish now**, or wait for the 60-second cache policy; test with a production build.                                                            |

## Source repository

The folder includes a local Git repository. Its initial commit is explicitly labelled as an **AI-assisted scaffold**, not student authorship. Use `git log --oneline` to inspect it. Create your own remote repository, make genuine team changes and record each member’s actual contributions before submission. No GitHub upload or CI execution has been performed for you.

## Delivery status and academic integrity

This package contains the application, tests, setup scripts, documentation and measured local evidence. A **public hosting URL, real team commit history, team contribution statement and live presentation** require the team’s own accounts and participation. They must not be represented as already completed by this package.

Substantial code and documentation were generated with an AI assistant. Declare this assistance as required by the brief, review and adapt the code, and be able to explain it. Any included scaffold history is the assistant’s development history, not evidence that students wrote those commits.
