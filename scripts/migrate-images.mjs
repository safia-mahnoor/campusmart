import "./env.mjs";
import pg from "pg";
import path from "node:path";
import { readFile, stat, mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { getCloudinarySettings } from "../src/lib/cloudinary-settings.mjs";
import { uploadCloudImage } from "../src/lib/cloudinary-upload.mjs";

// Preview by default. --apply explicitly changes image URLs in the selected database.
const apply = process.argv.includes("--apply");
let source;
try {
  source = new URL(process.env.DATABASE_URL ?? "");
} catch {
  throw new Error(
    "DATABASE_URL is missing or invalid. Check your private .env.local.",
  );
}
if (
  !["localhost", "127.0.0.1", "::1", "[::1]"].includes(source.hostname) &&
  !process.argv.includes("--allow-remote")
)
  throw new Error(
    "Run this against your local CampusMart database. A remote source requires --allow-remote.",
  );
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1,
});
const directory = path.resolve(process.env.UPLOAD_DIR ?? "./data/uploads");
try {
  const rows = (
    await pool.query(
      "SELECT id,product_id,url,position FROM product_images WHERE url LIKE '/uploads/%' ORDER BY url,id",
    )
  ).rows;
  const urls = [...new Set(rows.map((row) => row.url))];
  // Check every local source before uploading or updating anything.
  for (const url of urls) {
    if (
      !/^\/uploads\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.webp$/.test(
        url,
      )
    )
      throw new Error(
        "A database image reference is not a recognised local upload. No files were migrated.",
      );
    const info = await stat(path.join(directory, path.basename(url))).catch(
      () => null,
    );
    if (!info?.isFile() || info.size > 5 * 1024 * 1024)
      throw new Error(
        `Local picture missing or too large: ${path.basename(url)}. Keep data/uploads from the computer where you uploaded it.`,
      );
  }
  console.log(`Database: ${source.hostname}${source.pathname}`);
  console.log(
    `${urls.length} local picture files referenced by ${rows.length} database rows.`,
  );
  if (!urls.length)
    console.log(
      "Nothing to migrate. Existing cloud images and bundled sample images are left unchanged.",
    );
  else if (!apply)
    console.log(
      "PREVIEW ONLY: no uploads or database changes. Next: npm.cmd run images:cloud -- --apply",
    );
  else {
    const settings = getCloudinarySettings();
    if (!settings)
      throw new Error("Add your Cloudinary credentials to .env.local first.");
    console.log(`Destination Cloudinary account: ${settings.cloud_name}`);
    await mkdir("data", { recursive: true });
    const journal = `data/cloudinary-migration-${Date.now()}.json`;
    const record = {
      createdAt: new Date().toISOString(),
      originalRows: rows,
      migrated: [],
    };
    await writeFile(journal, JSON.stringify(record, null, 2), { flag: "wx" });
    for (const [index, url] of urls.entries()) {
      const name = path.basename(url);
      const buffer = await sharp(await readFile(path.join(directory, name)), {
        limitInputPixels: 25_000_000,
      })
        .rotate()
        .resize({
          width: 1280,
          height: 1280,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 82 })
        .toBuffer();
      // Deterministic ID + overwrite:false make interrupted migrations safe to retry.
      const uploaded = await uploadCloudImage(
        buffer,
        `campusmart/migrated/${name.slice(0, -5)}`,
      );
      const changed = await pool.query(
        "UPDATE product_images SET url=$1 WHERE url=$2",
        [uploaded.url, url],
      );
      record.migrated.push({
        from: url,
        to: uploaded.url,
        changedRows: changed.rowCount,
      });
      await writeFile(journal, JSON.stringify(record, null, 2));
      console.log(`Migrated ${index + 1}/${urls.length}: ${name}`);
    }
    console.log(
      "DONE. Local pictures were kept. Restart the website (or rebuild production) and check your products.",
    );
    console.log(
      "Create a fresh database backup AFTER this migration for the online database.",
    );
    console.log(`Private recovery journal: ${journal}`);
  }
} catch (error) {
  console.error(
    error instanceof Error ? error.message : "Image migration failed.",
  );
  process.exitCode = 1;
} finally {
  await pool.end();
}
