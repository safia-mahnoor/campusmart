# Keep your pictures online with Cloudinary

This update keeps local disk uploads available and adds optional Cloudinary storage. Your existing products, prices and accounts are not replaced. Real Cloudinary access requires your own account credentials; the supplied tests mock the provider and do not claim an actual account upload.

## Apply the update on Windows

Stop the website with Ctrl+C; leave Docker Desktop running. Extract the update ZIP, open its `files` folder, and copy its contents into your existing `campusmart` folder. Merge folders and replace matching files. Do not replace/delete your whole project folder. No `.env.local`, database backup or uploaded pictures are included in this update.

Run `npm.cmd install` after copying. The package changes add the official Cloudinary SDK and the migration command.

## Add private credentials

In your existing `.env.local`, keep all existing lines and append:

```dotenv
IMAGE_STORAGE=cloudinary
CLOUDINARY_CLOUD_NAME=YOUR_ACTUAL_CLOUD_NAME
CLOUDINARY_API_KEY=YOUR_ACTUAL_API_KEY
CLOUDINARY_API_SECRET=YOUR_ACTUAL_API_SECRET
```

Copy the exact values from Cloudinary's API Keys page. Do not paste the API secret in chat or commit `.env.local`. Alternatively the official `CLOUDINARY_URL=cloudinary://API_KEY:API_SECRET@CLOUD_NAME` replaces the three credential variables. Do not set both styles with conflicting values. Restart Next.js after changing them because the allowed image hostname/path is configured during startup/build.

## Move existing pictures

First create a fresh database backup using the previously supplied Docker pg_dump/copy commands. Keep `data/uploads`.

```powershell
npm.cmd run db:up
npm.cmd run images:cloud
```

The first migration invocation is a preview: it checks every local picture referenced by the selected database and shows a count. It does not upload or change records.

When the count looks correct:

```powershell
npm.cmd run images:cloud -- --apply
npm.cmd run dev
```

The migration uploads existing local WebP photos, replaces only their database URLs, keeps all local files and saves a private recovery journal under `data`. It skips bundled sample pictures and already migrated URLs. An interrupted run can be retried. Run it while no one is editing products. Existing local `/uploads` references still work locally until migrated; they will not work on an ephemeral host.

Check several products in an Incognito window and confirm the images appear in your Cloudinary Media Library. After success create a NEW database backup: that one contains the cloud photo links and is the snapshot to restore to the online database.

Future vendor uploads use Cloudinary automatically. The browser prepares up to five original JPG/PNG/WebP images (5 MB each), resizes to at most 1280 pixels per side and compresses each to at most 500 KiB before submission. This keeps the request below the free web host's request-body limit. The server still checks file type, size and decoded content, strips metadata and saves WebP using the SDK's signed server upload. Secrets are never sent to the browser. JavaScript must be enabled for this upload form.

## Push the update to your existing GitHub repository

The user has already created the repository and initial push; preserve its history. Review `git status --short`, then:

```powershell
git add package.json package-lock.json next.config.ts src scripts/migrate-images.mjs tests/unit/cloud-images.test.ts docs/CLOUDINARY_SETUP.md
git commit -m "Add cloud photo storage and existing image migration"
git push
```

Local `data`, environment files, database snapshots and credentials must remain ignored. Only source and safe templates are pushed.

## Hosting settings later

On the web host set the same server-side Cloudinary credentials plus `IMAGE_STORAGE=cloudinary`, a production PostgreSQL `DATABASE_URL`, the real HTTPS `NEXT_PUBLIC_SITE_URL`, independent strong session/revalidation secrets, and a bounded database pool. Do not run the local demo setup/seed on the live database. Move the current database separately and change/disable publicly known demo account passwords before public access.

Your pictures and database remain separate services. This update does not create a hosted database or publish the website. Free service quotas still apply.

## Verification and limits

Unit tests cover credential parsing, URL allowlisting and provider failure/cleanup with a mocked SDK. Local browser tests cover actual image preparation, upload and rendering through the unchanged local storage option. A production Next build validates the cloud-aware image configuration. The final handoff notes record exact checks run. Actual Cloudinary authentication, migration of the user's computer's pictures and hosted delivery must be verified after the user supplies credentials locally; no such success is assumed.

Primary implementation references:

- https://cloudinary.com/documentation/node_image_and_video_upload
- https://cloudinary.com/documentation/node_integration
- https://vercel.com/docs/functions/limitations
- Installed Next.js documentation under node_modules/next/dist/docs
