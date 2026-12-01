import { NextResponse } from "next/server";
import { requireSession } from "@/lib/auth/require-session";
import { getDb } from "@/lib/db";
import { importSeoOwners } from "@/lib/seo/import-owners";

// TEMPORARY — runs the one-time SEO Owner import from the team's Google
// Sheet inside the deployment, where the production DATABASE_URL lives
// (it's a Sensitive env var, so it can't be pulled to run the CLI script
// locally). Remove this route once the owners are in.
//
//   GET /api/admin/import-seo-owners          -> dry run, shows what would change
//   GET /api/admin/import-seo-owners?apply=1  -> writes
//
// Signed-in team members only (middleware + requireSession). Never
// overwrites an owner that's already set, so a repeat visit is harmless.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await requireSession();
  const apply = new URL(request.url).searchParams.get("apply") === "1";
  const db = await getDb();
  const result = await importSeoOwners(db, { apply, userEmail: session.email });
  const footer = apply ? "" : "\nOpen this URL with ?apply=1 to write.";
  return new NextResponse(result.lines.join("\n") + footer + "\n", {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}
