import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";

import detailAfter from "@/assets/detail-1-after.jpg";
import lawnAfter from "@/assets/lawn-1-after.jpg";
import mowerAfter from "@/assets/mower-1-after.jpg";
import repairAfter from "@/assets/repair-2-after.jpg";
import heroHome from "@/assets/hero-hill-country-home.jpg";
import cleanoutHaul from "@/assets/cleanout-haul.jpg";
import { NoElectricalBadge } from "@/components/site/brand";
import { PageBand, PageShell } from "@/components/site/page-shell";
import { SERVICES, formatMoney, startingPrice, type ServiceId } from "@/lib/pricing";
import { SMS_LINK, TEL_LINK } from "@/lib/site";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "Services | County Line Property and Equipment, Johnson City TX" },
      {
        name: "description",
        content:
          "Lawn & property care, small engine & ATV repair, handyman repairs, detailing, furniture moving, hauling, cleanouts and move-out cleaning in Blanco County. No electrical work.",
      },
      { property: "og:title", content: "Services — County Line Property and Equipment" },
      {
        property: "og:description",
        content: "Six kinds of work, one local crew serving Johnson City and the Texas Hill Country.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ServicesPage,
});

const DETAILS: Record<ServiceId, { image: string; alt: string; intro: string; items: string[]; rate: string }> = {
  lawn: {
    image: lawnAfter,
    alt: "Freshly mowed and edged front lawn at dusk",
    intro: "Regular mowing for town lots and acreage, plus the cleanups that keep a Hill Country place looking cared for.",
    items: ["Mowing & acreage maintenance", "Trimming & edging", "Seasonal cleanup & leaf haul-off", "Brush & cedar clearing"],
    rate: "$90/acre mowing + $40 trim & edge",
  },
  engine: {
    image: mowerAfter,
    alt: "Tuned-up red push mower on a workbench",
    intro: "Bring it by or we'll pick it up. Mowers, saws and ATVs tuned and running right before the season hits.",
    items: ["Lawnmower & zero-turn tune-ups", "Chainsaw & trimmer service", "ATV / UTV maintenance", "Blade & chain sharpening"],
    rate: "Tune-ups from $65 · shop labor $65/hr",
  },
  handyman: {
    image: repairAfter,
    alt: "Rebuilt cedar ranch gate on new hinges",
    intro: "The fix-it list around the house, barn and fence line. Materials are billed at cost, no markup surprises.",
    items: ["Fence & gate repair", "Fixtures & hardware (non-electrical)", "Drywall & woodwork repairs", "Organizing garages & sheds"],
    rate: "$55/hr + $25 trip charge",
  },
  detailing: {
    image: detailAfter,
    alt: "Detailed green pickup truck on a ranch driveway",
    intro: "From caked ranch mud to a clean cab. Trucks, SUVs, ATVs, utility vehicles and farm equipment.",
    items: ["Exterior wash & wax", "Interior deep clean", "Full detail packages", "ATV, UTV & farm equipment"],
    rate: "Full detail from $150 (car) · sized by vehicle",
  },
  moving: {
    image: heroHome,
    alt: "Limestone Hill Country home",
    intro: "A strong back and a trailer when you need it. Local moves, deliveries and the heavy stuff.",
    items: ["Furniture moving & transport", "Loading & unloading", "Local hauls up to 30 miles", "Appliance & heavy item lifting"],
    rate: "$75/hr crew · trailer $50",
  },
  cleanout: {
    image: cleanoutHaul,
    alt: "Pickup and trailer loaded with old furniture and yard debris outside a Hill Country house",
    intro: "Junk haul-off by the load, move-out cleaning, or both in one package. Priced by load size or property size.",
    items: ["Haul-off by pickup or trailer load", "Move-out cleaning (emptied homes)", "Cleanout + cleaning packages", "Mobile homes to 4-bedroom houses"],
    rate: "Pickup load $150 · trailer loads $300–$800 · cleaning from $275",
  },
};

function ServicesPage() {
  return (
    <PageShell>
      <PageBand eyebrow="MAINTAIN • REPAIR • IMPROVE" title="Services">
        <p className="mt-4 max-w-2xl text-cream/85 md:text-lg">
          Six kinds of work, one local crew. Jerm does the job on site; Jenn handles quotes and scheduling from the office.
        </p>
        <NoElectricalBadge className="mt-6" />
      </PageBand>

      <nav aria-label="Jump to a service" className="no-scrollbar sticky top-0 z-30 flex gap-2 overflow-x-auto border-b border-tan bg-cream/95 px-5 py-3 backdrop-blur md:px-12">
        {SERVICES.map((s) => (
          <a key={s.id} href={`#${s.id}`} className="shrink-0 rounded-full border border-tan bg-surface px-4 py-2 text-sm hover:border-forest">
            <span className="mr-1.5 font-display text-amber">{s.num}</span>
            {s.homeLabel}
          </a>
        ))}
      </nav>

      <div className="space-y-6 px-5 py-12 md:space-y-8 md:px-12 md:py-16">
        {SERVICES.map((s, i) => {
          const d = DETAILS[s.id];
          return (
            <section
              key={s.id}
              id={s.id}
              className="grid scroll-mt-20 overflow-hidden rounded-card border border-tan bg-surface md:grid-cols-2"
            >
              <img
                src={d.image}
                alt={d.alt}
                loading="lazy"
                width={1200}
                height={900}
                className={cn("aspect-[4/3] h-full w-full object-cover md:aspect-auto", i % 2 === 1 && "md:order-2")}
              />
              <div className="flex flex-col p-6 md:p-8 lg:p-10">
                <span className="font-display text-2xl text-amber">{s.num}</span>
                <h2 className="mt-3 font-display text-2xl leading-tight text-forest md:text-3xl">{s.fullName}</h2>
                <p className="mt-3 text-char/75">{d.intro}</p>
                <ul className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
                  {d.items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-pine" />
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-dashed border-tan pt-5">
                  <div>
                    <p className="eyebrow text-char/60">Ballpark from</p>
                    <p className="font-display text-3xl text-forest">{formatMoney(startingPrice(s.id))}</p>
                    <p className="text-xs text-char/60">{d.rate}</p>
                  </div>
                  <Link
                    to="/estimate"
                    search={{ service: s.id }}
                    className="inline-flex h-12 items-center gap-2 rounded-full bg-amber px-6 font-semibold text-char transition-colors hover:bg-gold"
                  >
                    Get a ballpark <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </section>
          );
        })}

        <section className="grid gap-6 rounded-card border-2 border-forest bg-tan/40 p-6 md:grid-cols-[1fr_auto] md:items-center md:p-8">
          <div>
            <h2 className="font-display text-2xl text-forest">What we don't do: electrical work</h2>
            <p className="mt-2 max-w-2xl text-char/75">
              No wiring, outlets, panels, ceiling fans or light-fixture hookups. If your job has an electrical piece, Jenn can point
              you to a licensed electrician and we'll handle the rest.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={TEL_LINK} className="rounded-full border-2 border-forest px-5 py-2.5 font-semibold text-forest hover:bg-surface">
              Call the Office
            </a>
            <a href={SMS_LINK} className="rounded-full bg-forest px-5 py-2.5 font-semibold text-gold hover:bg-pine">
              Text Jenn
            </a>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
