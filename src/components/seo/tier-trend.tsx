import { ArrowDownIcon, ArrowUpIcon, MinusIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Tier, Trend } from "@/lib/seo/compute";
import type { SeoSource } from "@/lib/seo/types";

// Same 4 buckets + No Data as _tier()/TIER_LABELS in the Python original,
// just without the emoji (color does the same job in a real UI). One hue
// per step — green, cobalt, amber, red — so "Moderate" no longer shares
// amber with every warning on the page and the scale reads at a glance.
const TIER_STYLE: Record<Tier, { label: string; className: string }> = {
  strong: { label: "Strong", className: "border-success/30 bg-success/10 text-success" },
  moderate: { label: "Moderate", className: "border-primary/30 bg-primary/10 text-primary" },
  small: { label: "Small", className: "border-warning/30 bg-warning/10 text-warning" },
  minimal: { label: "Minimal", className: "border-destructive/30 bg-destructive/10 text-destructive" },
  no_data: { label: "No data", className: "border-border bg-muted text-muted-foreground" },
};

export function TierBadge({ tier }: { tier: Tier }) {
  const { label, className } = TIER_STYLE[tier];
  return (
    <Badge variant="outline" className={cn("font-medium", className)}>
      {label}
    </Badge>
  );
}

const TREND_STYLE: Record<Trend, { label: string; className: string; icon: typeof ArrowUpIcon | null }> = {
  low_vol: { label: "Too little data", className: "text-muted-foreground", icon: null },
  growing_fast: { label: "Growing fast", className: "text-success", icon: ArrowUpIcon },
  growing: { label: "Growing", className: "text-success", icon: ArrowUpIcon },
  stable: { label: "Stable", className: "text-muted-foreground", icon: MinusIcon },
  declining: { label: "Declining", className: "text-warning", icon: ArrowDownIcon },
  falling_fast: { label: "Falling fast", className: "text-destructive", icon: ArrowDownIcon },
  unknown: { label: "—", className: "text-muted-foreground/50", icon: null },
};

export function TrendIndicator({ trend }: { trend: Trend }) {
  const { label, className, icon: Icon } = TREND_STYLE[trend];
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm", className)}>
      {Icon && <Icon className="size-3.5" aria-hidden />}
      {label}
    </span>
  );
}

// The Sheet's "Source" column. Search Console numbers are real clicks;
// Ahrefs is an estimate, used only when Search Console has nothing.
const SOURCE_STYLE: Record<SeoSource, { label: string; title: string; className: string }> = {
  gsc: { label: "Search Console", title: "Real clicks from Google Search Console", className: "border-border text-muted-foreground" },
  ahrefs: {
    label: "Ahrefs estimate",
    title: "No Search Console data — traffic is Ahrefs' estimate",
    className: "border-warning/30 text-warning italic",
  },
  none: { label: "No source", title: "Neither Search Console nor Ahrefs has data", className: "border-border text-muted-foreground/60" },
};

export function SourceBadge({ source, short = false }: { source: SeoSource; short?: boolean }) {
  const { label, title, className } = SOURCE_STYLE[source];
  const shortLabel = source === "gsc" ? "GSC" : source === "ahrefs" ? "Ahrefs" : "—";
  return (
    <Badge variant="outline" title={title} className={cn("font-normal", className)}>
      {short ? shortLabel : label}
    </Badge>
  );
}
