import { Link } from "@tanstack/react-router";

import logo from "@/assets/county-line-logo.webp.asset.json";
import { HOURS, NAV_LINKS, OFFICE_PHONE_DISPLAY, SERVICE_AREA, SMS_LINK, TEL_LINK } from "@/lib/site";

import { NoElectricalBadge } from "./brand";

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-forest text-cream">
      <div className="grid gap-10 px-5 py-14 md:grid-cols-3 md:items-center md:px-12">
        <div className="relative grid h-40 place-items-center overflow-hidden rounded-card bg-pine">
          <div className="absolute h-36 w-36 rounded-full border-2 border-dashed border-gold/70" />
          <div className="h-3 w-3 rounded-full bg-amber ring-4 ring-amber/30" />
          <span className="absolute bottom-3 left-4 text-xs text-cream/70">{SERVICE_AREA}</span>
        </div>
        <div className="space-y-1 text-sm">
          <p className="mb-2 font-display text-lg text-gold">Hours</p>
          {HOURS.map((h) => (
            <p key={h.label} className={h.closed ? "text-cream/60" : undefined}>
              {h.label}
            </p>
          ))}
        </div>
        <div className="rounded-card border-2 border-gold px-6 py-5 text-center md:justify-self-end">
          <p className="font-display text-gold">Licensed &amp; Insured</p>
          <p className="mt-1 text-xs text-cream/70">Texas · Blanco County</p>
        </div>
      </div>

      <div className="border-t border-cream/10 px-5 pb-28 pt-8 md:px-12 md:pb-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-5">
            <div className="shrink-0 rounded-card bg-surface p-2">
              <img src={logo.url} alt="County Line Property and Equipment logo" width={160} height={107} loading="lazy" className="h-auto w-32 md:w-40" />
            </div>
            <div className="space-y-2 text-sm">
              <p className="font-semibold">Local. Reliable. Here to Help.</p>
              <p className="text-cream/70">
                <a href={TEL_LINK} className="hover:text-gold">{OFFICE_PHONE_DISPLAY}</a>
                {" · "}
                <a href={SMS_LINK} className="hover:text-gold">Text Jenn</a>
              </p>
              <NoElectricalBadge />
            </div>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-cream/80">
            <Link to="/" className="hover:text-gold">Home</Link>
            {NAV_LINKS.map((l) => (
              <Link key={l.to} to={l.to} className="hover:text-gold">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="mt-8 text-xs text-cream/50">© 2026 County Line Property and Equipment · Johnson City, TX</p>
      </div>
    </footer>
  );
}
