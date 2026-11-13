import type { ReactNode } from "react";

import { MobileContactBar } from "./mobile-contact-bar";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export function PageShell({
  children,
  title,
  mobileBar = true,
}: {
  children: ReactNode;
  title?: string | undefined;
  mobileBar?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <SiteHeader title={title} />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      {mobileBar && <MobileContactBar />}
    </div>
  );
}

/** Forest title band used on the inner pages. */
export function PageBand({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-forest text-cream">
      <div className="absolute inset-0 bg-gradient-to-r from-forest via-forest to-amber/25" />
      <div className="relative px-5 py-14 md:px-12 md:py-16">
        <p className="eyebrow text-gold">{eyebrow}</p>
        <h1 className="mt-3 font-display text-4xl leading-[1.05] md:text-5xl">{title}</h1>
        {children}
      </div>
    </section>
  );
}
