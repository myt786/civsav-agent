import "./env";
import { getDb } from "../src/lib/db";
import { importSeoOwners } from "../src/lib/seo/import-owners";

// CLI for the one-time SEO Owner import (see src/lib/seo/import-owners.ts).
// The same import can run inside the deployment via
// /api/admin/import-seo-owners, which has the production DATABASE_URL.
//
// Usage:
//   pnpm db:import-seo-owners            # dry run — prints what would change
//   pnpm db:import-seo-owners --apply    # writes

async function main() {
  const apply = process.argv.includes("--apply");
  const db = await getDb();
  const result = await importSeoOwners(db, { apply, userEmail: "import:google-sheet" });
  for (const line of result.lines) console.log(line);
  if (!apply) console.log("Re-run with --apply to write.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
