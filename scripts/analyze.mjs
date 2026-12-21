import "./env.mjs";
import { spawnSync } from "node:child_process";
import {
  readFile,
  writeFile,
  mkdir,
  copyFile,
  readdir,
} from "node:fs/promises";
import { gzipSync } from "node:zlib";
import vm from "node:vm";
const component = "src/app/(shop)/products/_components/filter-toggle.tsx";
const original = await readFile(component, "utf8");
function build() {
  const result = spawnSync(
    process.execPath,
    ["node_modules/next/dist/bin/next", "build", "--webpack"],
    { stdio: "inherit", env: { ...process.env, ANALYZE: "true" } },
  );
  if (result.status !== 0) throw new Error("Analysis build failed.");
}
async function metrics(label) {
  const manifestFile =
    ".next/server/app/(shop)/products/page_client-reference-manifest.js";
  const context = { globalThis: {} };
  vm.runInNewContext(await readFile(manifestFile, "utf8"), context);
  const manifests = context.globalThis.__RSC_MANIFEST;
  const entry = Object.values(manifests)[0];
  const modules = [];
  for (const [name, data] of Object.entries(entry.clientModules)) {
    if (!name.includes("/src/") || name.endsWith(".css")) continue;
    let raw = 0,
      gzip = 0;
    const chunks = [
      ...new Set(
        data.chunks.filter((x) => typeof x === "string" && x.endsWith(".js")),
      ),
    ];
    for (const name of chunks) {
      const file = await readFile(".next/" + name);
      raw += file.length;
      gzip += gzipSync(file).length;
    }
    modules.push({
      name: name.split("/src/").pop(),
      rawBytes: raw,
      gzipBytes: gzip,
      chunks,
    });
  }
  modules.sort((a, b) => b.gzipBytes - a.gzipBytes);
  const result = {
    label,
    measuredAt: new Date().toISOString(),
    method:
      "Client-reference manifest: sum of emitted chunks per client boundary; shared chunks count in each boundary, so do not sum rows",
    modules,
  };
  await writeFile(
    `docs/evidence/bundle-${label}.json`,
    JSON.stringify(result, null, 2),
  );
  for (const name of await readdir(".next/analyze").catch(() => []))
    if (name.endsWith(".html"))
      await copyFile(
        ".next/analyze/" + name,
        `docs/evidence/bundle-${label}-${name}`,
      );
  console.log(label, modules.slice(0, 4));
}
await mkdir("docs/evidence", { recursive: true });
try {
  const eager = original
    .replace(
      /import dynamic from ['"]next\/dynamic['"];?/,
      "import FilterPanel from './filter-panel';",
    )
    .replace(/const FilterPanel\s*=\s*dynamic\([\s\S]*?\);\s*/, "");
  await writeFile(component, eager);
  build();
  await metrics("before");
} finally {
  await writeFile(component, original);
}
build();
await metrics("after");
console.log(
  "Final source restored: filters and their Zod validation load on demand.",
);
