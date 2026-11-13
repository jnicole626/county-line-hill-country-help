import { cn } from "@/lib/utils";

const STEPS = [
  { label: "Service Selection", target: "service" },
  { label: "Job Scope & Details", target: "scope" },
  { label: "Ballpark Estimate & Booking", target: "quote" },
] as const;

/** Progress strip under the header. `done` marks every step complete (after sending). */
export function StepsBanner({ done = false }: { done?: boolean }) {
  return (
    <div className="flex h-12 items-center gap-3 overflow-x-auto border-b-4 border-gold bg-pine px-5 text-sm font-medium text-cream/70 no-scrollbar md:gap-4 md:px-12">
      {STEPS.map((s, i) => {
        const complete = done || i < 2;
        const current = !done && i === 2;
        return (
          <div key={s.target} className="flex shrink-0 items-center gap-3 md:gap-4">
            {i > 0 && <span className="h-px w-6 bg-cream/30 md:w-10" />}
            <a
              href={done ? undefined : `#${s.target}`}
              className={cn("flex items-center gap-2", current && "font-semibold text-cream")}
              aria-current={current ? "step" : undefined}
            >
              <span
                className={cn(
                  "grid h-6 w-6 place-items-center rounded-full text-xs font-bold",
                  complete ? "bg-gold text-forest" : "border-2 border-gold text-gold",
                )}
              >
                {complete ? "✓" : i + 1}
              </span>
              <span className={cn(!current && "hidden sm:inline")}>{s.label}</span>
            </a>
          </div>
        );
      })}
      <span className="ml-auto hidden shrink-0 text-xs font-semibold tracking-[0.2em] text-gold lg:inline">
        MAINTAIN • REPAIR • IMPROVE
      </span>
    </div>
  );
}
