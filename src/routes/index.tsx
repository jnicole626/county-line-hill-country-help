import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import hero from "@/assets/hero-hill-country-home.jpg";
import { BallparkTeaser, TEASER_CONTROLS } from "@/components/home/ballpark-teaser";
import { RecentWork } from "@/components/home/recent-work";
import { TeamSection } from "@/components/home/team-section";
import { PageShell } from "@/components/site/page-shell";
import { SERVICES, type ServiceId } from "@/lib/pricing";
import { TEL_LINK } from "@/lib/site";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "County Line Property and Equipment | Johnson City, TX contract labor" },
      {
        name: "description",
        content:
          "Lawn & property care, small engine & ATV repair, handyman repairs, detailing and furniture moving across Blanco County. Get an instant ballpark estimate.",
      },
      { property: "og:title", content: "County Line Property and Equipment — Maintain • Repair • Improve" },
      {
        property: "og:description",
        content: "Local, reliable property care, equipment repair and contract labor in Johnson City and the Texas Hill Country.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [service, setService] = useState<ServiceId>("lawn");
  const [value, setValue] = useState(TEASER_CONTROLS.lawn.defaultValue);

  const pickService = (s: ServiceId) => {
    setService(s);
    setValue(TEASER_CONTROLS[s].defaultValue);
  };

  return (
    <PageShell>
      <section className="relative overflow-hidden">
        <img src={hero} alt="Limestone Hill Country home on a dry hillside" width={1600} height={900} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-forest via-forest/85 to-amber/30" />
        <div className="relative max-w-3xl px-5 pt-16 pb-24 text-cream md:px-12 md:py-24">
          <p className="mb-5 text-xs font-semibold tracking-[0.2em] text-gold">LOCAL. RELIABLE. HERE TO HELP.</p>
          <h1 className="font-display text-[2.6rem] leading-[1.05] md:text-6xl">
            Maintain <span className="text-gold">•</span> Repair <span className="text-gold">•</span> Improve
          </h1>
          <p className="mt-6 max-w-xl text-base text-cream/85 md:text-lg">
            Local, reliable property care, equipment repair, and contract labor across Blanco County. (No electrical work.)
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link to="/estimate" className="rounded-full bg-amber px-6 py-3.5 text-center font-semibold text-char transition-colors hover:bg-gold">
              Get Instant Ballpark Estimate
            </Link>
            <a href={TEL_LINK} className="rounded-full border border-cream/50 px-6 py-3.5 text-center font-semibold transition-colors hover:bg-cream/10">
              Call the Office
            </a>
          </div>
        </div>
      </section>

      <section aria-label="Services" className="relative -mt-10 grid grid-cols-2 gap-3 px-5 sm:grid-cols-3 md:grid-cols-5 md:gap-4 md:px-12">
        {SERVICES.map((s, i) => {
          const active = s.id === service;
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                pickService(s.id);
                document.getElementById("ballpark")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className={cn(
                "flex flex-col items-start rounded-card p-4 text-left transition-colors md:p-5",
                active ? "border-b-4 border-gold bg-forest text-cream" : "border border-tan bg-surface hover:border-forest",
                i === SERVICES.length - 1 && "col-span-2 sm:col-span-1",
              )}
            >
              <span className={cn("font-display text-2xl", active ? "text-gold" : "text-amber")}>{s.num}</span>
              <p className="mt-4 font-semibold md:mt-6">{s.homeLabel}</p>
            </button>
          );
        })}
      </section>

      <BallparkTeaser service={service} value={value} onServiceChange={pickService} onValueChange={setValue} />
      <RecentWork />
      <TeamSection />
    </PageShell>
  );
}
