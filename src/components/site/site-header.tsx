import { Link } from "@tanstack/react-router";
import { Menu, Phone } from "lucide-react";
import { useState } from "react";

import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { LOCATION_LINE, NAV_LINKS, OFFICE_PHONE_DISPLAY, SMS_LINK, TEL_LINK } from "@/lib/site";
import { usePortalAuth } from "@/hooks/use-portal-auth";

import { BrandMark, NoElectricalBadge } from "./brand";

export function SiteHeader({ title }: { title?: string | undefined }) {
  const [open, setOpen] = useState(false);
  const { user, isStaff, loading, error } = usePortalAuth();
  const accountPath = user && !error ? (isStaff ? "/office" : "/portal") : "/sign-in";
  const accountLabel = loading ? "Account" : user ? "My account" : "Sign in";

  return (
    <header data-kit-shell-part="header" className="bg-forest text-cream">
      <div className="flex h-16 items-center justify-between gap-4 px-5 md:px-12">
        <div className="flex min-w-0 items-center gap-6 lg:gap-8">
          <BrandMark />
          {title ? (
            <h1 className="hidden border-l border-cream/20 pl-8 font-display text-xl lg:block">
              {title}
            </h1>
          ) : (
            <nav
              aria-label="Main"
              className="hidden items-center gap-6 border-l border-cream/20 pl-6 text-sm font-medium lg:flex"
            >
              {NAV_LINKS.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  className="text-cream/75 transition-colors hover:text-gold"
                  activeProps={{ className: "text-gold" }}
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          )}
        </div>

        <div className="hidden items-center gap-6 text-sm md:flex xl:gap-7">
          <span className="hidden text-cream/70 xl:inline">{LOCATION_LINE}</span>
          <Link to={accountPath} className="shrink-0 font-semibold text-gold hover:text-cream">
            {accountLabel}
          </Link>
          <NoElectricalBadge className="hidden lg:inline-flex" />
          <a href={TEL_LINK} className="font-semibold hover:text-gold">
            {OFFICE_PHONE_DISPLAY}
          </a>
          <a
            href={SMS_LINK}
            className="rounded-full bg-gold px-4 py-2 font-semibold text-forest transition-colors hover:bg-amber"
          >
            Text Jenn
          </a>
          <MobileMenu open={open} setOpen={setOpen} className="lg:hidden" />
        </div>

        <div className="flex shrink-0 items-center gap-2 md:hidden">
          <a
            href={TEL_LINK}
            aria-label={`Call the office at ${OFFICE_PHONE_DISPLAY}`}
            className="grid h-10 w-10 place-items-center rounded-full border border-cream/30 text-gold"
          >
            <Phone className="h-4 w-4" />
          </a>
          <MobileMenu open={open} setOpen={setOpen} />
        </div>
      </div>
    </header>
  );
}

function MobileMenu({
  open,
  setOpen,
  className,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  className?: string;
}) {
  const { user, isStaff, error } = usePortalAuth();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open menu"
        className={`grid h-10 w-10 place-items-center rounded-full border border-cream/30 text-cream ${className ?? ""}`}
      >
        <Menu className="h-5 w-5" />
      </SheetTrigger>
      <SheetContent side="right" className="w-[300px] border-l-0 bg-forest text-cream">
        <SheetHeader>
          <SheetTitle className="font-display text-xl text-cream">County Line</SheetTitle>
        </SheetHeader>
        <nav aria-label="Mobile" className="mt-2 flex flex-col px-4">
          <Link
            to="/"
            onClick={() => setOpen(false)}
            className="border-b border-cream/10 py-3 font-semibold"
            activeOptions={{ exact: true }}
            activeProps={{ className: "text-gold" }}
          >
            Home
          </Link>
          {NAV_LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className="border-b border-cream/10 py-3 font-semibold"
              activeProps={{ className: "text-gold" }}
            >
              {l.label}
            </Link>
          ))}
          <Link
            to={user && !error ? (isStaff ? "/office" : "/portal") : "/sign-in"}
            onClick={() => setOpen(false)}
            className="border-b border-cream/10 py-3 font-semibold text-gold"
          >
            {user ? "My account" : "Sign in / create account"}
          </Link>
        </nav>
        <div className="mt-6 space-y-3 px-4">
          <p className="text-sm text-cream/70">{LOCATION_LINE}</p>
          <a
            href={TEL_LINK}
            className="flex h-12 items-center justify-center rounded-full border border-cream/40 font-semibold"
          >
            Call {OFFICE_PHONE_DISPLAY}
          </a>
          <a
            href={SMS_LINK}
            className="flex h-12 items-center justify-center rounded-full bg-gold font-semibold text-forest"
          >
            Text Jenn
          </a>
          <NoElectricalBadge className="mt-2" />
        </div>
      </SheetContent>
    </Sheet>
  );
}
