import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useState } from "react";

import { HOME_CATEGORY_LABELS, PROJECTS, WORK_CATEGORIES, type WorkCategory } from "@/lib/gallery";
import { cn } from "@/lib/utils";

function Tile({ src, alt, badge, className }: { src: string; alt: string; badge: "BEFORE" | "AFTER"; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-card", className)}>
      <img src={src} alt={alt} loading="lazy" width={1200} height={900} className="h-full w-full object-cover" />
      <span
        className={cn(
          "absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-bold",
          badge === "AFTER" ? "bg-gold text-forest md:top-4 md:left-4" : "bg-char/80 text-cream",
        )}
      >
        {badge}
      </span>
    </div>
  );
}

export function RecentWork() {
  const [category, setCategory] = useState<WorkCategory>("lawncare");
  const [first, second] = PROJECTS.filter((p) => p.category === category);

  return (
    <section className="px-5 pb-16 md:px-12 md:pb-20">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="font-display text-3xl text-forest">Recent Work</h2>
        <div role="tablist" aria-label="Filter recent work" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 text-sm sm:mx-0 sm:px-0">
          {WORK_CATEGORIES.map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={c === category}
              onClick={() => setCategory(c)}
              className={cn(
                "shrink-0 rounded-full px-4 py-2 transition-colors",
                c === category ? "bg-forest text-cream" : "border border-tan hover:border-forest",
              )}
            >
              {HOME_CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {first && (
          <>
            <Tile src={first.after} alt={`${first.title} in ${first.place}, after`} badge="AFTER" className="col-span-2 aspect-[4/3] md:row-span-2 md:aspect-auto" />
            <Tile src={first.before} alt={`${first.title}, before`} badge="BEFORE" className="aspect-[4/3]" />
          </>
        )}
        {second && (
          <>
            <Tile src={second.after} alt={`${second.title} in ${second.place}, after`} badge="AFTER" className="aspect-[4/3]" />
            <Tile src={second.before} alt={`${second.title}, before`} badge="BEFORE" className="aspect-[4/3]" />
          </>
        )}
        <Link
          to="/gallery"
          search={{ filter: category }}
          className="group grid aspect-[4/3] place-items-center rounded-card bg-tan/60 p-4 text-center transition-colors hover:bg-tan"
        >
          <span>
            <span className="block font-display text-lg text-forest">See all work</span>
            <span className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-char/70 group-hover:text-forest">
              Before &amp; after photos <ArrowRight className="h-4 w-4" />
            </span>
          </span>
        </Link>
      </div>
    </section>
  );
}
