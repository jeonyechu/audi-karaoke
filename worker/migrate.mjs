import { missingColumns, missingReviewColumns } from "./columns.mjs";
// Never rebuild tables. SQLite lacks ADD COLUMN IF NOT EXISTS.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
const cwd = fileURLToPath(new URL(".", import.meta.url));
const [mode, dir] = process.argv.slice(2);
if (!(
  (mode === "--local" && dir) ||
  (mode === "--remote" && process.env.CONFIRM_D1 === "audi-admin")
))
  throw Error("Explicit D1 target required");
const args = mode === "--local" ? [mode, "--persist-to", dir] : [mode, "--yes"];
function run(command) {
  const cli = process.env.WRANGLER;
  const data = execFileSync(
    cli || "npx",
    [
      ...(cli ? [] : ["--yes", "wrangler@4.177.0"]),
      "d1",
      "execute",
      "audi-admin",
      ...args,
      "--json",
      "--command",
      command,
    ],
    { cwd, encoding: "utf8" },
  );
  const rows = JSON.parse(data);
  if (!rows.length || rows.some((r) => !r.success))
    throw Error("Migration failed");
  return rows.at(-1).results;
}
const file = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
run(file("schema.sql") + "\n" + file("inquiries.sql"));
const reviewCols = new Set(run("PRAGMA table_info(guest_reviews)").map((c) => c.name));
const reviewAdditions = missingReviewColumns(reviewCols);
const cols = new Set(run("PRAGMA table_info(inquiries)").map((c) => c.name));
const additions = missingColumns(cols);
run([
  ...reviewAdditions,
  ...additions,
  "CREATE INDEX IF NOT EXISTS guest_status ON guest_reviews(state,created DESC);",
  "CREATE INDEX IF NOT EXISTS guest_duplicate ON guest_reviews(fingerprint,created);",
  file("inquiry-board.sql"),
].join("\n"));
console.log("D1 migration OK, columns added:", reviewAdditions.length + additions.length);
