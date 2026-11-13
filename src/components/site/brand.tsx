import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

/** Arched "CL" badge + wordmark from the UI kit header. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <Link to="/" className={cn("flex min-w-0 items-center gap-3", className)} aria-label="County Line Property & Equipment, home">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-t-full rounded-b-md border-2 border-cream bg-gradient-to-b from-amber to-gold font-display text-sm text-forest">
        CL
      </span>
      <span className="min-w-0 font-display text-lg leading-none tracking-wide">
        County Line
        <span className="mt-1 block font-sans text-[10px] font-semibold tracking-[0.2em] text-gold">
          PROPERTY &amp; EQUIPMENT
        </span>
      </span>
    </Link>
  );
}

export function NoElectricalBadge({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tracking-wide",
        tone === "light" ? "border border-gold/70 text-gold" : "border border-forest/30 bg-surface text-forest",
        className,
      )}
    >
      <svg aria-hidden width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
        <path d="M3 3l18 18" />
      </svg>
      No electrical work
    </span>
  );
}
