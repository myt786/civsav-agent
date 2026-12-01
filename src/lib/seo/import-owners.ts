import { and, eq, inArray } from "drizzle-orm";
import type { getDb } from "../db";
import { clientPlatformAccounts, clientSeoMonthly, clients, configChanges } from "../db/schema";

// One-time import of SEO Owners from the team's Google Sheet ("Dashboard"
// tab, SEO Owner column, as of the 5th November 2026 run — data month
// October 2026) into client_seo_monthly. Shared by the CLI script
// (scripts/import-seo-owners.ts) and the temporary admin route
// (/api/admin/import-seo-owners), which runs it inside the deployment where
// the production DATABASE_URL lives.
//
// Matching is by DOMAIN via each client's ahrefs/search_console mapping,
// same as import-seo-clients.ts — never by name.
//
// Owners are written to OWNER_MONTH. The /seo page carries an owner
// forward into later months until someone changes it, so this one month
// is enough for every month after it too.
//
// Never overwrites: a client that already has an owner for OWNER_MONTH is
// skipped, and only seo_owner is written (status/notes/hours untouched).
// Safe to run more than once.

export const OWNER_MONTH = "2026-10";

// Domain -> owner, copied from the Sheet's Dashboard tab. Clients with a
// blank owner there are left out. "Audit" is what the Sheet has in the
// owner column for those clients, kept as written.
const SHEET_OWNERS: Record<string, string> = {
  "cranenetwork.com": "Wajahat Ali",
  "simplysalad.com": "Wajahat Ali",
  "massiskabob.com": "Qamar",
  "apacheequipment.com": "Majid",
  "azagc.org": "Wajahat Ali",
  "partnerrentals.com": "Wajahat Ali",
  "hillviewequip.com": "Audit",
  "reichmansales.com": "Wajahat Ali",
  "wolfmachinerysupply.com": "Wajahat Ali",
  "centralsalesinc.com": "Majid",
  "renewables.com": "Majid",
  "hillcrane.com": "Majid",
  "damstrong.net": "Majid",
  "northeastshoring.com": "Prabhat",
  "northernohtruckcenter.com": "Wajahat Ali",
  "liveoakequipment.com": "Majid",
  "ccdieselperformance.com": "Wajahat Ali",
  "2mmachinery.com": "Majid",
  "victoryirrigation.com": "Qamar",
  "concordcrestrealestate.com": "Majid",
  "piledrivingusa.com": "Majid",
  "carboncycleconsulting.com": "Wajahat Ali",
  "alkodumptrailers.com": "Majid",
  "omegafarmsupply.com": "Audit",
  "smartbusinesscredit.com": "Wajahat Ali",
  "louisianatractorsandmowers.com": "Wajahat Ali",
  "graphenepowerstorage.com": "Wajahat Ali",
  "targetedplantnutrition.com": "Audit",
  "incontrolpremiums.com": "Audit",
  "rpmsnowkc.com": "Audit",
  "midlandexcavators.com": "Majid",
  "missouriconcrete.com": "Majid",
  "chickenhouses.com": "Majid",
  "creedfuels.com": "Wajahat Ali",
  // Blank on the Dashboard tab; owner taken from the "6th August 2026" tab
  // (where Qamar appears as tanoliqamar@gmail.com).
  "fivestarequipment.com": "Qamar",
  "tranquilobay.com": "Qamar",
  "scottequip.com": "Qamar",
  "agdistribution.com": "Qamar",
  "upriseenergy.com": "Qamar",
  "specialtydronesolutions.com": "Qamar",
  "wcprocessors.com": "Qamar",
  "feassetgroup.com": "Qamar",
  "aptsol.net": "Qamar",
  "carnetwork.com": "Majid",
};

function normalizeDomain(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^sc-domain:/, "")
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/+$/, "");
}

export interface SeoOwnerImportResult {
  applied: boolean;
  month: string;
  lines: string[];
  written: number;
  skipped: number;
  unmatched: string[];
}

export async function importSeoOwners(
  db: Awaited<ReturnType<typeof getDb>>,
  { apply, userEmail }: { apply: boolean; userEmail: string },
): Promise<SeoOwnerImportResult> {
  const mappings = await db
    .select({ clientId: clientPlatformAccounts.clientId, externalId: clientPlatformAccounts.externalId })
    .from(clientPlatformAccounts)
    .where(inArray(clientPlatformAccounts.platform, ["ahrefs", "search_console"]));
  const allClients = await db.select({ id: clients.id, name: clients.name }).from(clients);
  const nameById = new Map(allClients.map((c) => [c.id, c.name]));

  const clientsByDomain = new Map<string, Set<string>>();
  for (const m of mappings) {
    const domain = normalizeDomain(m.externalId);
    const set = clientsByDomain.get(domain) ?? new Set<string>();
    set.add(m.clientId);
    clientsByDomain.set(domain, set);
  }

  const lines: string[] = [];
  let written = 0;
  let skipped = 0;
  const unmatched: string[] = [];

  for (const [domain, owner] of Object.entries(SHEET_OWNERS)) {
    const ids = clientsByDomain.get(domain);
    if (!ids || ids.size === 0) {
      unmatched.push(domain);
      continue;
    }
    for (const clientId of ids) {
      const name = nameById.get(clientId) ?? clientId;
      const [existing] = await db
        .select()
        .from(clientSeoMonthly)
        .where(and(eq(clientSeoMonthly.clientId, clientId), eq(clientSeoMonthly.month, OWNER_MONTH)))
        .limit(1);
      if (existing?.seoOwner) {
        lines.push(`skip   ${name} (${domain}) — already "${existing.seoOwner}"`);
        skipped++;
        continue;
      }
      lines.push(`${apply ? "set   " : "would "} ${name} (${domain}) -> ${owner}`);
      written++;
      if (!apply) continue;
      await db
        .insert(clientSeoMonthly)
        .values({ clientId, month: OWNER_MONTH, seoOwner: owner, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: [clientSeoMonthly.clientId, clientSeoMonthly.month],
          set: { seoOwner: owner, updatedAt: new Date() },
        });
      // Same audit trail the /seo edit form writes (settings/audit.ts is
      // server-only, so the row is inserted directly).
      await db
        .insert(configChanges)
        .values({ userEmail, clientId, field: "seo_owner", oldValue: null, newValue: owner });
    }
  }

  lines.push("");
  lines.push(`${apply ? "Wrote" : "Would write"} ${written} owner(s) for ${OWNER_MONTH}; skipped ${skipped} already set.`);
  if (unmatched.length > 0) lines.push(`No client found for: ${unmatched.join(", ")}`);
  if (!apply) lines.push("Dry run — nothing written.");

  return { applied: apply, month: OWNER_MONTH, lines, written, skipped, unmatched };
}
