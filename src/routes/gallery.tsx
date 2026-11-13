import { Link, createFileRoute } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { z } from "zod";

import { BeforeAfter } from "@/components/site/before-after";
import { PageBand, PageShell } from "@/components/site/page-shell";
import { GALLERY_CATEGORY_LABELS, PROJECTS, WORK_CATEGORIES } from "@/lib/gallery";
import { cn } from "@/lib/utils";

const FILTERS = ["all", ...WORK_CATEGORIES] as const;
type Filter = (typeof FILTERS)[number];

export const Route = createFileRoute("/gallery")({
  validateSearch: z.object({ filter: z.enum(FILTERS).optional() }),
  head: () => ({
    meta: [
      { title: "Our Work: Before & After Photos | County Line Property and Equipment" },
      {
        name: "description",
        content:
          "Before and after photos of lawn care, brush clearing, detailing, repairs and small engine work around Johnson City and Blanco County.",
      },
      { property: "og:title", content: "Before & after — County Line Property and Equipment" },
      { property: "og:description", content: "Real Hill Country jobs: lawns, trucks, gates, mowers and more." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GalleryPage,
});

const LABELS: Record<Filter, string> = { all: "All", ...GALLERY_CATEGORY_LABELS };

function GalleryPage() {
  const { filter = "all" } = Route.useSearch();
  const projects = filter === "all" ? PROJECTS : PROJECTS.filter((p) => p.category === filter);

  return (
    <PageShell>
      <PageBand eyebrow="LOCAL. RELIABLE. HERE TO HELP." title="Recent Work">
        <p className="mt-4 max-w-2xl text-cream/85 md:text-lg">
          Drag the slider on any photo to see the before and after. Every job here was done by Jerm around Blanco County.
        </p>
      </PageBand>

      <div className="px-5 py-10 md:px-12 md:py-14">
        <div role="tablist" aria-label="Filter work" className="no-scrollbar -mx-5 mb-8 flex gap-2 overflow-x-auto px-5 text-sm md:mx-0 md:px-0">
          {FILTERS.map((f) => (
            <Link
              key={f}
              role="tab"
              aria-selected={f === filter}
              to="/gallery"
              search={f === "all" ? {} : { filter: f }}
              replace
              resetScroll={false}
              className={cn(
                "shrink-0 rounded-full px-4 py-2 transition-colors",
                f === filter ? "bg-forest text-cream" : "border border-tan bg-surface hover:border-forest",
              )}
            >
              {LABELS[f]}
            </Link>
          ))}
        </div>

        {projects.length === 0 ? (
          <div className="rounded-card border border-dashed border-tan bg-surface p-10 text-center">
            <p className="font-display text-xl text-forest">No photos in this category yet</p>
            <p className="mt-2 text-char/70">Jerm's adding new jobs all the time.</p>
            <Link to="/gallery" className="mt-4 inline-block font-semibold text-forest underline">
              See all work
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((p) => (
              <article key={p.id} className="overflow-hidden rounded-card border border-tan bg-surface">
                <BeforeAfter before={p.before} after={p.after} alt={p.title} className="rounded-none" />
                <div className="p-5">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="rounded-full bg-tan/60 px-3 py-1 font-semibold text-forest">{GALLERY_CATEGORY_LABELS[p.category]}</span>
                    <span className="flex items-center gap-1 text-char/60">
                      <MapPin className="h-3.5 w-3.5" /> {p.place}
                    </span>
                  </div>
                  <h2 className="mt-3 font-display text-lg text-forest">{p.title}</h2>
                  <p className="mt-1 text-sm text-char/70">{p.summary}</p>
                </div>
              </article>
            ))}
          </div>
        )}

        <section className="mt-12 grid gap-6 rounded-ticket bg-forest p-6 text-cream md:grid-cols-[1fr_auto] md:items-center md:p-8">
          <div>
            <h2 className="font-display text-2xl">Got a job like these?</h2>
            <p className="mt-2 text-cream/75">Get an instant ballpark from our standard rates, then Jenn confirms by call or text.</p>
          </div>
          <Link to="/estimate" className="rounded-full bg-amber px-6 py-3.5 text-center font-semibold text-char hover:bg-gold">
            Get Instant Ballpark Estimate
          </Link>
        </section>
      </div>
    </PageShell>
  );
}
