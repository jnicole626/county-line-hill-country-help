import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { format, parseISO } from "date-fns";
import { CalendarDays, Loader2, MessageSquare, Phone } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";

import { FieldError, FieldLabel } from "@/components/estimate/controls";
import { PhotoDropzone } from "@/components/estimate/photo-dropzone";
import { PricingNotice, QuoteHeader } from "@/components/estimate/quote-card";
import { ScopeControls, describeScope } from "@/components/estimate/scope-controls";
import { StepsBanner } from "@/components/estimate/steps-banner";
import { TEASER_CONTROLS } from "@/components/home/ballpark-teaser";
import { PageShell } from "@/components/site/page-shell";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { TIME_WINDOWS, contactSchema, formatPhone, normalizePhone, type ContactFields } from "@/lib/booking-schema";
import { submitBooking } from "@/lib/booking.functions";
import {
  SERVICES,
  SERVICE_IDS,
  calculateQuote,
  defaultScope,
  formatRange,
  getService,
  type JobScope,
  type Quote,
  type ServiceId,
} from "@/lib/pricing";
import { OFFICE_PHONE_DISPLAY, SMS_LINK, TEL_LINK } from "@/lib/site";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  service: z.enum(SERVICE_IDS).optional(),
  amount: z.number().optional(),
});

export const Route = createFileRoute("/estimate")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Instant Ballpark Estimate & Booking | County Line Property and Equipment" },
      {
        name: "description",
        content:
          "Pick a service, set the job size and get an instant ballpark from our standard Hill Country rates. Send the request and Jenn confirms by call or text.",
      },
      { property: "og:title", content: "Instant ballpark estimate — County Line Property and Equipment" },
      {
        property: "og:description",
        content: "Lawn care, engine repair, handyman, detailing and moving estimates for Johnson City and Blanco County.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EstimatePage,
});

function initialScope(service?: ServiceId, amount?: number): JobScope {
  const s = service ?? "lawn";
  if (amount === undefined || !Number.isFinite(amount)) return defaultScope(s);
  const c = TEASER_CONTROLS[s];
  const v = Math.min(c.max, Math.max(c.min, Math.round(amount / c.step) * c.step));
  return c.toScope(v);
}

const EMPTY_CONTACT: ContactFields = {
  name: "",
  phone: "",
  email: "",
  address: "",
  preferredDate: "",
  timeWindow: "morning",
  notes: "",
};

type Errors = Partial<Record<keyof ContactFields, string>>;
type Sent = { id: string; low: number; high: number; photoCount: number; scope: JobScope; quote: Quote; contact: ContactFields };

const FIELD_ORDER: (keyof ContactFields)[] = ["preferredDate", "address", "name", "phone", "email", "notes"];

function EstimatePage() {
  const search = Route.useSearch();
  const [scope, setScope] = useState<JobScope>(() => initialScope(search.service, search.amount));
  const [contact, setContact] = useState<ContactFields>(EMPTY_CONTACT);
  const [photos, setPhotos] = useState<File[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [attempted, setAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState<Sent | null>(null);
  const submit = useServerFn(submitBooking);
  const quoteRef = useRef<HTMLElement>(null);

  const quote = useMemo(() => calculateQuote(scope), [scope]);
  const [quoteVisible, setQuoteVisible] = useState(false);

  useEffect(() => {
    const el = quoteRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setQuoteVisible(!!entry?.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, [sent]);

  const validate = (c: ContactFields): Errors => {
    const r = contactSchema.safeParse(c);
    if (r.success) return {};
    const out: Errors = {};
    for (const issue of r.error.issues) {
      const k = issue.path[0] as keyof ContactFields;
      if (!out[k]) out[k] = issue.message;
    }
    return out;
  };

  const update = <K extends keyof ContactFields>(key: K, value: ContactFields[K]) => {
    const next = { ...contact, [key]: value };
    setContact(next);
    if (attempted) setErrors(validate(next));
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAttempted(true);
    setServerError(null);
    const found = validate(contact);
    setErrors(found);
    const first = FIELD_ORDER.find((k) => found[k]);
    if (first) {
      document.getElementById(`field-${first}`)?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("payload", JSON.stringify({ ...contact, service: scope.service, scope }));
      photos.forEach((p) => fd.append("photos", p));
      const res = await submit({ data: fd });
      if (!res.ok) {
        setServerError(res.error);
        return;
      }
      setSent({ ...res, scope, quote, contact });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error(err);
      setServerError("We couldn't send your request. Check your connection and try again, or call the office.");
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setSent(null);
    setContact(EMPTY_CONTACT);
    setPhotos([]);
    setErrors({});
    setAttempted(false);
    setScope(defaultScope(scope.service));
    window.scrollTo({ top: 0 });
  };

  if (sent) {
    return (
      <PageShell title="Estimate & Booking">
        <StepsBanner done />
        <Confirmation sent={sent} onReset={reset} />
      </PageShell>
    );
  }

  const inputCls = (k: keyof ContactFields) =>
    cn(
      "w-full rounded-xl border bg-surface px-4 py-3 text-sm font-medium text-char placeholder:font-normal placeholder:text-char/45 focus:border-forest focus:outline-none",
      errors[k] ? "border-destructive" : "border-tan",
    );
  const aria = (k: keyof ContactFields) => ({
    id: `field-${k}`,
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": errors[k] ? `err-${k}` : undefined,
  });

  return (
    <PageShell title="Estimate & Booking" mobileBar={false}>
      <StepsBanner />
      <form onSubmit={onSubmit} noValidate className="grid items-start gap-8 px-5 py-8 pb-28 md:px-12 lg:grid-cols-[1fr_420px] lg:pb-12">
        <h1 className="sr-only lg:hidden">Estimate &amp; Booking</h1>
        <div className="min-w-0 space-y-6">
          <section id="service" className="scroll-mt-6">
            <h2 className="mb-3 font-display text-lg text-forest">Service</h2>
            <div role="radiogroup" aria-label="Service" className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-3 xl:grid-cols-5">
              {SERVICES.map((s, i) => {
                const active = s.id === scope.service;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => !active && setScope(defaultScope(s.id))}
                    className={cn(
                      "flex flex-col items-start rounded-card p-4 text-left transition-colors",
                      active ? "border-b-4 border-gold bg-forest text-cream" : "border border-tan bg-surface hover:border-forest",
                      i === SERVICES.length - 1 && "col-span-2 sm:col-span-1",
                    )}
                  >
                    <span className={cn("font-display text-xl", active ? "text-gold" : "text-amber")}>{s.num}</span>
                    <p className="mt-4 text-sm leading-snug font-semibold">{s.estimateLabel}</p>
                  </button>
                );
              })}
            </div>
          </section>

          <ScopeControls scope={scope} onChange={setScope} />
          <PhotoDropzone files={photos} onChange={setPhotos} />

          <section className="rounded-card border border-tan bg-surface p-5 md:p-6">
            <h2 className="mb-4 font-display text-lg text-forest">Schedule</h2>
            <div className="grid gap-4 text-sm md:grid-cols-[1fr_1fr_1.6fr]">
              <div>
                <FieldLabel>Preferred date</FieldLabel>
                <DateField value={contact.preferredDate} onChange={(v) => update("preferredDate", v)} invalid={!!errors.preferredDate} />
                <FieldError id="err-preferredDate" message={errors.preferredDate} />
              </div>
              <div>
                <FieldLabel>Time of day</FieldLabel>
                <div role="radiogroup" aria-label="Time of day" className="grid grid-cols-2 rounded-xl border border-tan bg-cream p-1">
                  {(Object.keys(TIME_WINDOWS) as (keyof typeof TIME_WINDOWS)[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      role="radio"
                      aria-checked={contact.timeWindow === w}
                      onClick={() => update("timeWindow", w)}
                      className={cn("rounded-lg py-2 text-center", contact.timeWindow === w && "bg-forest font-semibold text-cream")}
                    >
                      {TIME_WINDOWS[w]}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="field-address">
                  <FieldLabel>Address</FieldLabel>
                </label>
                <textarea
                  {...aria("address")}
                  rows={2}
                  autoComplete="street-address"
                  placeholder="Street address, Johnson City or nearby"
                  value={contact.address}
                  onChange={(e) => update("address", e.target.value)}
                  className={cn(inputCls("address"), "min-h-[50px] resize-none")}
                />
                <FieldError id="err-address" message={errors.address} />
              </div>
            </div>
            <div className="mt-4">
              <label htmlFor="field-notes">
                <FieldLabel>Job notes</FieldLabel>
              </label>
              <textarea
                {...aria("notes")}
                rows={3}
                maxLength={1000}
                placeholder="Gate code, where the equipment is, anything Jerm should know"
                value={contact.notes}
                onChange={(e) => update("notes", e.target.value)}
                className={cn(inputCls("notes"), "resize-y")}
              />
              <FieldError id="err-notes" message={errors.notes} />
            </div>
          </section>
        </div>

        <aside id="quote" ref={quoteRef} className="scroll-mt-6 overflow-hidden rounded-ticket border-2 border-forest bg-surface lg:sticky lg:top-6">
          <QuoteHeader quote={quote} />
          <div className="space-y-4 p-6">
            <PricingNotice />
            <div className="space-y-2.5">
              <div>
                <label htmlFor="field-name" className="sr-only">Your name</label>
                <input {...aria("name")} autoComplete="name" placeholder="Your name" value={contact.name} onChange={(e) => update("name", e.target.value)} className={inputCls("name")} />
                <FieldError id="err-name" message={errors.name} />
              </div>
              <div>
                <label htmlFor="field-phone" className="sr-only">Phone (for call or text)</label>
                <input
                  {...aria("phone")}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="Phone (for call or text)"
                  value={contact.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  onBlur={() => {
                    const n = normalizePhone(contact.phone);
                    if (n) update("phone", formatPhone(n));
                  }}
                  className={inputCls("phone")}
                />
                <FieldError id="err-phone" message={errors.phone} />
              </div>
              <div>
                <label htmlFor="field-email" className="sr-only">Email (optional)</label>
                <input {...aria("email")} type="email" autoComplete="email" placeholder="Email" value={contact.email} onChange={(e) => update("email", e.target.value)} className={inputCls("email")} />
                <FieldError id="err-email" message={errors.email} />
              </div>
            </div>
            {serverError && (
              <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-char">
                {serverError}
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-forest py-3.5 font-semibold text-gold transition-colors hover:bg-pine disabled:opacity-80"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Sending to the office…
                </>
              ) : (
                "Submit Request to Office"
              )}
            </button>
            <p className="text-center text-xs leading-relaxed text-char/60">
              No upfront payment • Jenn will call or text to confirm within 2 hours • No electrical work
            </p>
          </div>
        </aside>
      </form>

      {/* Phone: keep the live ballpark in view while adjusting the job. */}
      <div
        aria-hidden={quoteVisible || undefined}
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t-2 border-gold bg-forest px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-cream transition-transform duration-300 lg:hidden",
          quoteVisible && "translate-y-full",
        )}
      >
        <div className="min-w-0">
          <p className="text-[10px] font-semibold tracking-widest text-gold">BALLPARK</p>
          <p className="truncate font-display text-xl">{formatRange(quote.low, quote.high)}</p>
        </div>
        <button
          type="button"
          onClick={() => quoteRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
          className="shrink-0 rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-forest"
        >
          Book this job
        </button>
      </div>
    </PageShell>
  );
}

function DateField({ value, onChange, invalid }: { value: string; onChange: (v: string) => void; invalid: boolean }) {
  const [open, setOpen] = useState(false);
  const selected = value ? parseISO(value) : undefined;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        id="field-preferredDate"
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? "err-preferredDate" : undefined}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-xl border bg-surface px-4 py-3 text-left font-medium focus:border-forest focus:outline-none",
          invalid ? "border-destructive" : "border-tan",
          !selected && "font-normal text-char/45",
        )}
      >
        {selected ? format(selected, "EEE, MMM d") : "Pick a date"}
        <CalendarDays className="h-4 w-4 shrink-0 text-amber" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto rounded-card border-tan p-0">
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(d) => {
            if (d) onChange(format(d, "yyyy-MM-dd"));
            setOpen(false);
          }}
          disabled={[{ before: today }, { dayOfWeek: [0] }]}
          className="rounded-card bg-surface"
        />
        <p className="px-4 pb-3 text-xs text-char/60">Sundays closed</p>
      </PopoverContent>
    </Popover>
  );
}

function Confirmation({ sent, onReset }: { sent: Sent; onReset: () => void }) {
  const service = getService(sent.scope.service);
  const firstName = sent.contact.name.trim().split(/\s+/)[0];
  const details: [string, string][] = [
    ["Service", service.fullName],
    ["Job", describeScope(sent.scope).join(" · ")],
    ["Preferred", `${format(parseISO(sent.contact.preferredDate), "EEEE, MMM d")} · ${TIME_WINDOWS[sent.contact.timeWindow]}`],
    ["Address", sent.contact.address],
    ["Contact", [sent.contact.name, sent.contact.phone, sent.contact.email].filter(Boolean).join(" · ")],
    ["Photos", sent.photoCount ? `${sent.photoCount} attached` : "None attached"],
  ];
  if (sent.contact.notes) details.push(["Notes", sent.contact.notes]);

  return (
    <div className="grid items-start gap-8 px-5 py-8 md:px-12 lg:grid-cols-[1fr_420px]">
      <section className="rounded-card border border-tan bg-surface p-6 md:p-8" aria-live="polite">
        <p className="eyebrow text-amber">Request sent to the office</p>
        <h2 className="mt-2 font-display text-3xl leading-tight text-forest">Thanks, {firstName}. Your request is in.</h2>
        <p className="mt-3 text-char/70">Here's what Jenn received. Keep this page if you'd like a copy.</p>
        <dl className="mt-6 divide-y divide-tan border-y border-tan text-sm">
          {details.map(([k, v]) => (
            <div key={k} className="grid gap-1 py-3 sm:grid-cols-[120px_1fr] sm:gap-4">
              <dt className="text-xs font-semibold tracking-widest text-char/60 uppercase">{k}</dt>
              <dd className="font-medium break-words text-char">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={onReset} className="h-12 rounded-full border-2 border-forest px-6 font-semibold text-forest hover:bg-tan/40">
            Start another estimate
          </button>
          <Link to="/" className="flex h-12 items-center justify-center rounded-full bg-forest px-6 font-semibold text-gold hover:bg-pine">
            Back to home
          </Link>
        </div>
      </section>

      <aside className="overflow-hidden rounded-ticket border-2 border-forest bg-surface lg:sticky lg:top-6">
        <QuoteHeader quote={sent.quote} label="Your ballpark" />
        <div className="space-y-5 p-6">
          <div>
            <p className="eyebrow text-amber">What happens next</p>
            <ol className="mt-3 space-y-3 text-sm">
              {[
                "Jenn will call or text you within 2 business hours.",
                "She'll confirm the final price before any work starts.",
                "Jerm shows up on the day you agree on. No upfront payment.",
              ].map((t, i) => (
                <li key={t} className="flex gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gold font-display text-xs text-forest">{i + 1}</span>
                  <span className="pt-0.5">{t}</span>
                </li>
              ))}
            </ol>
          </div>
          <PricingNotice />
          <div>
            <p className="mb-2 text-sm text-char/70">Need it sooner?</p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <a href={TEL_LINK} className="flex h-11 items-center justify-center gap-1.5 rounded-full border-2 border-forest font-semibold text-forest">
                <Phone className="h-4 w-4" /> {OFFICE_PHONE_DISPLAY}
              </a>
              <a href={SMS_LINK} className="flex h-11 items-center justify-center gap-1.5 rounded-full bg-forest font-semibold text-gold">
                <MessageSquare className="h-4 w-4" /> Text Jenn
              </a>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
