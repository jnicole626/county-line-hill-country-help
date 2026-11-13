import { useId, useState } from "react";

import { cn } from "@/lib/utils";

/** Drag-to-compare card: the "before" photo is revealed from the left over the "after" photo. */
export function BeforeAfter({
  before,
  after,
  alt,
  className,
}: {
  before: string;
  after: string;
  alt: string;
  className?: string;
}) {
  const [pos, setPos] = useState(50);
  const id = useId();

  return (
    <div className={cn("relative aspect-[4/3] select-none overflow-hidden rounded-card bg-tan/60", className)}>
      <img src={after} alt={`${alt}, after`} loading="lazy" width={1200} height={900} className="absolute inset-0 h-full w-full object-cover" />
      <img
        src={before}
        alt={`${alt}, before`}
        loading="lazy"
        width={1200}
        height={900}
        className="absolute inset-0 h-full w-full object-cover"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      />
      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-cream" style={{ left: `${pos}%` }}>
        <span className="absolute top-1/2 left-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-cream bg-forest text-gold shadow-lg">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
            <path d="m9 6-6 6 6 6M15 6l6 6-6 6" />
          </svg>
        </span>
      </div>
      <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-char/80 px-3 py-1 text-xs font-bold text-cream">BEFORE</span>
      <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-gold px-3 py-1 text-xs font-bold text-forest">AFTER</span>
      <label htmlFor={id} className="sr-only">
        Slide to compare before and after
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}
