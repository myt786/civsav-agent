"use server";

import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth/require-session";
import { getDb } from "@/lib/db";
import { clientSeoMonthly, clientSeoRecommendations } from "@/lib/db/schema";
import { parseStoredRecommendations, type RecStatus } from "@/lib/seo/recommendation-items";
import { logChanges } from "@/lib/settings/audit";

const seoMonthlySchema = z.object({
  seoOwner: z.string().trim().max(200).nullable(),
  status: z.string().trim().max(50).nullable(),
  notes: z.string().trim().max(4000).nullable(),
  hoursSpent: z.number({ message: "Hours must be a number." }).min(0, "Hours can't be negative.").max(1000).nullable(),
});

function readFormData(formData: FormData) {
  const toNullableString = (v: FormDataEntryValue | null) => {
    if (typeof v !== "string") return null;
    const trimmed = v.trim();
    return trimmed.length > 0 ? trimmed : null;
  };
  // Blank -> null (not filled in); anything else must parse as a number —
  // NaN is passed through so the schema rejects it with a clear message.
  const toNullableHours = (v: FormDataEntryValue | null) => {
    const text = toNullableString(v);
    return text === null ? null : Number(text);
  };
  return seoMonthlySchema.safeParse({
    seoOwner: toNullableString(formData.get("seoOwner")),
    status: toNullableString(formData.get("status")),
    notes: toNullableString(formData.get("notes")),
    hoursSpent: toNullableHours(formData.get("hoursSpent")),
  });
}

// The client and month come from the page (bound into the form), but a
// server action can be called with anything — check them before writing,
// so a stray value can't create a row for a made-up month or client.
const targetSchema = z.object({
  clientId: z.string().uuid(),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
});

export interface SeoMonthlyFormState {
  error?: string;
}

// Upserts the CURRENT month's SEO Owner/Status/Hours/Notes for one client. There
// is no separate "carry forward" step — next month's Prev. Month Summary
// is simply this month's `notes`, read directly by getSeoDashboardData.
export async function updateSeoMonthly(
  clientId: string,
  month: string,
  _prevState: SeoMonthlyFormState,
  formData: FormData,
): Promise<SeoMonthlyFormState> {
  const session = await requireSession();
  if (!targetSchema.safeParse({ clientId, month }).success) {
    return { error: "Something went wrong — please reload the page and try again." };
  }
  const parsed = readFormData(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const db = await getDb();
  const [existing] = await db
    .select()
    .from(clientSeoMonthly)
    .where(and(eq(clientSeoMonthly.clientId, clientId), eq(clientSeoMonthly.month, month)))
    .limit(1);

  await db
    .insert(clientSeoMonthly)
    .values({ clientId, month, ...parsed.data, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: [clientSeoMonthly.clientId, clientSeoMonthly.month],
      set: { ...parsed.data, updatedAt: new Date() },
    });

  await logChanges(db, [
    {
      userEmail: session.email,
      clientId,
      field: "seo_owner",
      oldValue: existing?.seoOwner ?? null,
      newValue: parsed.data.seoOwner,
    },
    {
      userEmail: session.email,
      clientId,
      field: "seo_status",
      oldValue: existing?.status ?? null,
      newValue: parsed.data.status,
    },
    {
      userEmail: session.email,
      clientId,
      field: "seo_hours_spent",
      oldValue: existing?.hoursSpent != null ? String(existing.hoursSpent) : null,
      newValue: parsed.data.hoursSpent != null ? String(parsed.data.hoursSpent) : null,
    },
    {
      userEmail: session.email,
      clientId,
      field: "seo_notes",
      oldValue: existing?.notes ?? null,
      newValue: parsed.data.notes,
    },
  ]);

  revalidatePath("/seo");
  return {};
}

const recStatusSchema = z.object({
  clientId: z.string().uuid(),
  itemId: z.string().min(1).max(80),
  status: z.enum(["open", "done", "dismissed"]),
});

// Ticks a recommendation off (or turns it down, or reopens it). Saved on
// the stored list itself, so the next rewrite knows what's been handled.
export async function setRecommendationStatus(
  clientId: string,
  itemId: string,
  status: RecStatus,
): Promise<{ error?: string }> {
  await requireSession();
  const parsed = recStatusSchema.safeParse({ clientId, itemId, status });
  if (!parsed.success) return { error: "Something's off with that request — please refresh and try again." };

  const db = await getDb();
  const [row] = await db
    .select()
    .from(clientSeoRecommendations)
    .where(eq(clientSeoRecommendations.clientId, parsed.data.clientId))
    .limit(1);
  const stored = row ? parseStoredRecommendations(row.recommendations, row.sitemapUrlCount) : null;
  if (!stored || !stored.items.some((item) => item.id === parsed.data.itemId)) {
    return { error: "That recommendation was replaced by a newer list — refresh to see it." };
  }

  const now = new Date().toISOString();
  const items = stored.items.map((item) =>
    item.id === parsed.data.itemId
      ? { ...item, status: parsed.data.status, statusAt: parsed.data.status === "open" ? null : now }
      : item,
  );
  await db
    .update(clientSeoRecommendations)
    .set({ recommendations: { ...stored, items } })
    .where(eq(clientSeoRecommendations.clientId, parsed.data.clientId));
  revalidatePath("/seo");
  return {};
}
