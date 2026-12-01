"use client";

import type { ReactNode } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DataCell } from "@/components/dashboard/data-cell";
import { formatInteger, formatPercent, formatPosition } from "@/lib/dashboard/format";
import { cn } from "@/lib/utils";
import type { CellState } from "@/lib/dashboard/types";
import type { SeoClientRow } from "@/lib/seo/types";
import { SourceBadge, TierBadge, TrendIndicator } from "./tier-trend";

// The "Full sheet" view of the /seo portfolio: every column of the team's
// Google Sheet (seo-ai-tool's build_dashboard.py), in the same order, so
// nobody has to go back to the Sheet to see a number. The default view
// keeps the shorter, scannable layout.

const HEAD = "h-9 whitespace-nowrap bg-muted/40 text-xs font-medium tracking-wide text-muted-foreground uppercase";
// The client column stays put while the rest scrolls sideways.
const STICKY = "sticky left-0 z-10 bg-card";

function monthShort(month: string): string {
  return new Date(`${month}-01T00:00:00`).toLocaleString("en-US", { month: "short" });
}

function Dash() {
  return <span className="flex justify-end text-muted-foreground/50">—</span>;
}

function Num({ value, className }: { value: number | null; className?: string }) {
  if (value === null) return <Dash />;
  return <span className={cn("flex justify-end font-mono tabular-nums", className)}>{formatInteger(value)}</span>;
}

// Long free text (notes, AI recommendation): clamped to two lines in the
// grid, full text on hover.
function LongText({ text, muted = false }: { text: string | null; muted?: boolean }) {
  if (!text) return <span className="text-muted-foreground/50">—</span>;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className={cn("line-clamp-2 text-xs whitespace-normal", muted ? "text-muted-foreground italic" : "text-foreground")}>
          {text}
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-sm whitespace-pre-wrap">{text}</TooltipContent>
    </Tooltip>
  );
}

function cellNumber(cell: CellState<number> | undefined): number | null {
  return cell && (cell.kind === "ok" || cell.kind === "unverified") ? cell.value : null;
}

export function SeoSheetTable({
  rows,
  months,
  aiRecs,
  emptyMessage,
  onSelect,
  sortHeads,
}: {
  rows: SeoClientRow[];
  months: string[];
  aiRecs: Record<string, string>;
  emptyMessage: ReactNode;
  onSelect: (clientId: string) => void;
  // Sortable header cells from the parent table, so sorting is shared
  // between the two views.
  sortHeads: { client: ReactNode; tier: ReactNode; trend: ReactNode; clicks: ReactNode; mom: ReactNode; impressions: ReactNode; position: ReactNode; keywords: ReactNode };
}) {
  const newestIndex = months.length - 1;
  const columnCount = 23 + months.length - 1;

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {sortHeads.client}
          <TableHead className={HEAD}>Source</TableHead>
          {sortHeads.tier}
          {months.slice(0, -1).map((m) => (
            <TableHead key={m} className={cn(HEAD, "text-right")}>
              {monthShort(m)}
            </TableHead>
          ))}
          {sortHeads.clicks}
          <TableHead className={cn(HEAD, "text-right")}>3-mo avg</TableHead>
          {sortHeads.trend}
          {sortHeads.mom}
          {sortHeads.impressions}
          {sortHeads.position}
          {sortHeads.keywords}
          <TableHead className={cn(HEAD, "text-right")}>Top 3</TableHead>
          <TableHead className={cn(HEAD, "text-right")}>Kw 11–20</TableHead>
          <TableHead className={cn(HEAD, "text-right")}>New ref. domains</TableHead>
          <TableHead className={cn(HEAD, "text-right")}>Kw gained</TableHead>
          <TableHead className={cn(HEAD, "text-right")}>Kw lost</TableHead>
          <TableHead className={HEAD}>SEO owner</TableHead>
          <TableHead className={cn(HEAD, "text-right")}>Hours</TableHead>
          <TableHead className={HEAD}>Status</TableHead>
          <TableHead className={cn(HEAD, "min-w-56")}>Notes / action items</TableHead>
          <TableHead className={cn(HEAD, "min-w-56")}>Last month&apos;s notes</TableHead>
          <TableHead className={cn(HEAD, "min-w-72")}>AI recommendation</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 && (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={columnCount} className="h-24 text-center text-sm text-muted-foreground">
              {emptyMessage}
            </TableCell>
          </TableRow>
        )}
        {rows.map((row) => {
          const newest = row.months[newestIndex];
          return (
            <TableRow
              key={row.clientId}
              role="button"
              tabIndex={0}
              onClick={() => onSelect(row.clientId)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") onSelect(row.clientId);
              }}
              className="group h-12 cursor-pointer"
            >
              <TableCell className={cn(STICKY, "py-1 group-hover:bg-muted")}>
                <span className="flex flex-col">
                  <span className="font-medium text-foreground">{row.clientName}</span>
                  {row.domain && <span className="text-xs text-muted-foreground">{row.domain}</span>}
                </span>
              </TableCell>
              <TableCell className="py-0">
                <SourceBadge source={row.source} short />
              </TableCell>
              <TableCell className="py-0">
                <TierBadge tier={row.tier} />
              </TableCell>
              {row.months.slice(0, -1).map((m) => (
                <TableCell key={m.month} className="py-0">
                  <DataCell state={m.clicks} format={formatInteger} />
                </TableCell>
              ))}
              <TableCell className="py-0">
                {row.source === "ahrefs" ? (
                  <Num value={row.ahrefsTrafficEstimate} className="text-muted-foreground italic" />
                ) : (
                  <DataCell state={newest.clicks} format={formatInteger} />
                )}
              </TableCell>
              <TableCell className="py-0">
                <Num value={row.avg3 === null ? null : Math.round(row.avg3)} className="text-muted-foreground" />
              </TableCell>
              <TableCell className="py-0 whitespace-nowrap">
                <TrendIndicator trend={row.trend} />
              </TableCell>
              <TableCell className="py-0">
                {row.momPct === null ? (
                  <Dash />
                ) : (
                  <span
                    className={cn(
                      "flex justify-end font-mono tabular-nums",
                      Math.abs(row.momPct) < 0.05 ? "text-muted-foreground" : row.momPct > 0 ? "text-success" : "text-destructive",
                    )}
                  >
                    {formatPercent(row.momPct * 100)}
                  </span>
                )}
              </TableCell>
              <TableCell className="py-0">
                <DataCell state={newest.impressions} format={formatInteger} />
              </TableCell>
              <TableCell className="py-0">
                <DataCell state={newest.avgPosition} format={formatPosition} />
              </TableCell>
              <TableCell className="py-0">
                <DataCell state={row.organicKeywords} format={formatInteger} />
              </TableCell>
              <TableCell className="py-0">
                <DataCell state={row.organicKeywordsTop3} format={formatInteger} />
              </TableCell>
              <TableCell className="py-0">
                <DataCell state={row.keywordsPos11To20} format={formatInteger} />
              </TableCell>
              <TableCell className="py-0">
                <Num
                  value={row.newReferringDomains}
                  className={row.newReferringDomains !== null && row.newReferringDomains < 0 ? "text-destructive" : undefined}
                />
              </TableCell>
              <TableCell className="py-0">
                <Num value={cellNumber(row.keywordsGained)} className="text-success" />
              </TableCell>
              <TableCell className="py-0">
                <Num value={cellNumber(row.keywordsLost)} className="text-destructive" />
              </TableCell>
              <TableCell className="py-0 whitespace-nowrap text-muted-foreground">
                {row.seoOwner ? (
                  <span className={cn(row.seoOwnerCarried && "italic")} title={row.seoOwnerCarried ? "Carried over from an earlier month" : undefined}>
                    {row.seoOwner}
                  </span>
                ) : (
                  "—"
                )}
              </TableCell>
              <TableCell className="py-0">
                {row.hoursSpent === null ? (
                  <Dash />
                ) : (
                  <span className="flex justify-end font-mono tabular-nums">{row.hoursSpent}</span>
                )}
              </TableCell>
              <TableCell className="py-0 whitespace-nowrap">
                {row.status ? (
                  <span className={cn(row.status === "Done" ? "text-success" : row.status === "Blocked" ? "text-destructive" : "text-foreground")}>
                    {row.status}
                  </span>
                ) : (
                  <span className="text-muted-foreground/50">—</span>
                )}
              </TableCell>
              <TableCell className="max-w-64 py-1">
                <LongText text={row.notes} />
              </TableCell>
              <TableCell className="max-w-64 py-1">
                <LongText text={row.prevMonthSummary} muted />
              </TableCell>
              <TableCell className="max-w-80 py-1">
                <LongText text={aiRecs[row.clientId] ?? null} />
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
