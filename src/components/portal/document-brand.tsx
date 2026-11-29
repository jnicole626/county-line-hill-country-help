import { COMPANY_NAME, LOCATION_LINE, OFFICE_PHONE_DISPLAY, TEL_LINK } from "@/lib/site";

const LOGO_SRC = "/county-line-logo.webp";

export function CountyLineSeal() {
  return (
    <div
      aria-label="County Line Property and Equipment seal"
      className="relative grid h-24 w-24 shrink-0 place-items-center rounded-full border-[3px] border-forest bg-cream text-forest shadow-sm"
    >
      <span className="absolute inset-1 rounded-full border border-gold" aria-hidden />
      <span className="absolute top-2 text-[7px] font-bold tracking-[0.18em]">COUNTY LINE</span>
      <span className="font-display text-2xl leading-none">CL</span>
      <span className="absolute bottom-2 text-[6px] font-bold tracking-[0.12em]">
        PROPERTY &amp; EQUIP.
      </span>
    </div>
  );
}

export function DocumentBrand({
  title,
  reference,
  dateLabel,
  dateValue,
}: {
  title: string;
  reference: string;
  dateLabel: string;
  dateValue: string;
}) {
  return (
    <section
      data-document-brand
      className="overflow-hidden rounded-lg border border-forest/20 bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-5 px-5 py-5 md:px-7 md:py-6">
        <div className="min-w-0 flex-1">
          <img
            src={LOGO_SRC}
            alt={`${COMPANY_NAME} logo`}
            className="h-auto max-h-28 w-auto max-w-full object-contain object-left"
          />
        </div>
        <div className="flex items-center gap-5">
          <div className="text-right text-xs leading-relaxed text-char/75 md:text-sm">
            <p className="font-semibold text-forest">{COMPANY_NAME}</p>
            <p>{LOCATION_LINE}</p>
            <a href={TEL_LINK} className="font-semibold text-pine">
              Office: {OFFICE_PHONE_DISPLAY}
            </a>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-amber">
              Maintain · Repair · Improve
            </p>
          </div>
          <CountyLineSeal />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-forest px-5 py-3 text-cream md:px-7">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
            County Line customer document
          </p>
          <p className="mt-1 font-display text-2xl leading-none">{title}</p>
        </div>
        <div className="flex items-center gap-5 text-right text-xs md:text-sm">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cream/65">
              Reference
            </p>
            <p className="mt-1 font-semibold">{reference}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cream/65">
              {dateLabel}
            </p>
            <p className="mt-1 font-semibold">{dateValue}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
