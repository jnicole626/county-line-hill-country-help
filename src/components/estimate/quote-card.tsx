import { formatMoney, formatRange, type Quote } from "@/lib/pricing";

/** Forest "YOUR QUOTE" panel with the gold INSTANT ribbon. */
export function QuoteHeader({ quote, label = "Ballpark Estimate" }: { quote: Quote; label?: string }) {
  return (
    <div className="relative bg-forest px-6 pt-5 pb-6 text-cream">
      <span className="absolute top-0 right-6 rounded-b-md bg-gold px-3 pt-2 pb-3 text-[11px] font-bold tracking-widest text-forest">
        INSTANT
      </span>
      <p className="text-xs font-semibold tracking-widest text-gold">YOUR QUOTE</p>
      <dl className="mt-4 space-y-2 text-sm">
        {quote.lines.map((l) => (
          <div key={l.label} className="flex justify-between gap-4">
            <dt className="text-cream/75">{l.label}</dt>
            <dd className="shrink-0">{formatMoney(l.amount)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 border-t border-dashed border-gold/60 pt-5 font-display text-4xl" aria-live="polite">
        {formatRange(quote.low, quote.high)}
      </p>
      <p className="mt-1 text-sm font-semibold text-gold">
        {label}
        {quote.perVisit && <span className="font-normal text-cream/70"> · per visit</span>}
      </p>
      {quote.note && <p className="mt-2 text-xs text-cream/70">{quote.note}</p>}
    </div>
  );
}

export function PricingNotice() {
  return (
    <div className="rounded-xl border-l-4 border-amber bg-amber/15 p-4 text-sm leading-relaxed text-char">
      <b>Important:</b> Final pricing may vary based on exact on-site conditions, debris, or parts needed. Jenn will
      review and confirm before work begins.
    </div>
  );
}
