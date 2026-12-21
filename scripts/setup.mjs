import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
const major = Number(process.versions.node.split(".")[0]);
if (major < 22)
  throw new Error("Install Node.js 22 or 24 LTS, then reopen VS Code.");
if (!existsSync("package.json") || !existsSync(".env.example"))
  throw new Error("Open the campusmart folder containing package.json first.");
if (!existsSync(".env.local"))
  writeFileSync(".env.local", readFileSync(".env.example", "utf8"));
let env = readFileSync(".env.local", "utf8").replaceAll(
  "GENERATED_BY_NPM_RUN_SETUP",
  () => randomBytes(48).toString("hex"),
);
// String.replaceAll with a callback generates a different value for each secret.
writeFileSync(".env.local", env);
mkdirSync("data/uploads", { recursive: true });
mkdirSync("docs/evidence", { recursive: true });
function run(cmd, args) {
  const result = spawnSync(cmd, args, { stdio: "inherit", shell: false });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`${cmd} ${args.join(" ")} failed. See the message above.`);
}
if (!process.argv.includes("--skip-docker")) {
  console.log(
    "Checking Docker Desktop and starting the CampusMart database (port 55433)...",
  );
  run("docker", ["info", "--format", "{{.ServerVersion}}"]);
  run("docker", ["compose", "up", "-d", "--wait", "--wait-timeout", "120"]);
}
run(process.execPath, ["scripts/migrate.mjs"]);
run(process.execPath, ["scripts/seed.mjs"]);
console.log("\nSETUP COMPLETE. Next: npm run dev -> http://localhost:3000");
