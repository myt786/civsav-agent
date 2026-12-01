"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarIcon, Loader2Icon } from "lucide-react";

// Picks which month the /seo page reports on — the web version of the
// team's Google Sheet keeping one dated tab per monthly run. The newest
// option is the last complete month (the default view).
export function SeoMonthPicker({ value, options }: { value: string; options: string[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <label className="flex items-center gap-2 text-sm text-muted-foreground">
      {pending ? <Loader2Icon className="size-4 animate-spin" aria-hidden /> : <CalendarIcon className="size-4" aria-hidden />}
      <span className="sr-only">Report month</span>
      <select
        value={value}
        disabled={pending}
        onChange={(e) => {
          const month = e.target.value;
          startTransition(() => {
            router.push(month === options[0] ? "/seo" : `/seo?month=${month}`);
          });
        }}
        className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {options.map((m) => (
          <option key={m} value={m}>
            {new Date(`${m}-01T00:00:00`).toLocaleString("en-US", { month: "long", year: "numeric" })}
            {m === options[0] ? " (latest)" : ""}
          </option>
        ))}
      </select>
    </label>
  );
}
