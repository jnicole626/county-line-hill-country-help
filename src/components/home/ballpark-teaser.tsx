import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import {
  HAUL_LOAD_ORDER,
  LIMITS,
  OPTION_LABELS,
  SERVICES,
  calculateQuote,
  defaultScope,
  formatAcres,
  formatHours,
  formatRange,
  type DetailVehicle,
  type JobScope,
  type ServiceId,
} from "@/lib/pricing";

/** Vehicle sizes ordered smallest to largest for the detailing slider. */
export const VEHICLE_ORDER: DetailVehicle[] = ["atv", "car", "truck", "farm"];

type Control = {
  label: string;
  min: number;
  max: number;
  step: number;
  minLabel: string;
  maxLabel: string;
  format: (v: number) => string;
  defaultValue: number;
  toScope: (v: number) => JobScope;
};

export const TEASER_CONTROLS: Record<ServiceId, Control> = {
  lawn: {
    label: "YARD SIZE",
    ...LIMITS.acres,
    minLabel: "¼ acre",
    maxLabel: "5+ acres",
    format: formatAcres,
    defaultValue: 0.5,
    toScope: (v) => ({ ...(defaultScope("lawn") as Extract<JobScope, { service: "lawn" }>), acres: v }),
  },
  engine: {
    label: "REPAIR TIME",
    ...LIMITS.engineHours,
    minLabel: "1 hr",
    maxLabel: "6 hr",
    format: formatHours,
    defaultValue: 2,
    toScope: (v) => ({ service: "engine", equipment: "riding-mower", job: "repair", hours: v, pickup: false }),
  },
  handyman: {
    label: "JOB HOURS",
    ...LIMITS.handymanHours,
    minLabel: "1 hr",
    maxLabel: "8 hr",
    format: formatHours,
    defaultValue: 3,
    toScope: (v) => ({ service: "handyman", task: "fence", hours: v, materialsRun: false }),
  },
  detailing: {
    label: "VEHICLE SIZE",
    min: 0,
    max: 3,
    step: 1,
    minLabel: "ATV",
    maxLabel: "Farm equip.",
    format: (v) => OPTION_LABELS.detailVehicle[VEHICLE_ORDER[v] ?? "truck"],
    defaultValue: 2,
    toScope: (v) => ({ service: "detailing", vehicle: VEHICLE_ORDER[v] ?? "truck", pkg: "full", heavySoil: false }),
  },
  moving: {
    label: "CREW HOURS",
    ...LIMITS.movingHours,
    minLabel: "1 hr",
    maxLabel: "8 hr",
    format: formatHours,
    defaultValue: 2,
    toScope: (v) => ({ service: "moving", hours: v, distance: "in-town", trailer: true, stairs: false }),
  },
  cleanout: {
    label: "HAUL-OFF LOAD",
    min: 0,
    max: HAUL_LOAD_ORDER.length - 1,
    step: 1,
    minLabel: "Pickup",
    maxLabel: "Full trailer",
    format: (v) => OPTION_LABELS.haulLoad[HAUL_LOAD_ORDER[v] ?? "half"],
    defaultValue: 2,
    toScope: (v) => ({
      service: "cleanout",
      job: "haul",
      load: HAUL_LOAD_ORDER[v] ?? "half",
      loads: 1,
      property: "2br",
      condition: "moderate",
      addOns: [],
    }),
  },
};

export function BallparkTeaser({
  service,
  value,
  onServiceChange,
  onValueChange,
}: {
  service: ServiceId;
  value: number;
  onServiceChange: (s: ServiceId) => void;
  onValueChange: (v: number) => void;
}) {
  const control = TEASER_CONTROLS[service];
  const quote = calculateQuote(control.toScope(value));
  const fill = ((value - control.min) / (control.max - control.min)) * 100;

  return (
    <section id="ballpark" className="grid scroll-mt-6 items-center gap-10 px-5 py-16 md:px-12 md:py-20 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <h2 className="font-display text-3xl leading-tight text-forest md:text-4xl">Your ballpark, in about ten seconds.</h2>
        <p className="mt-4 text-char/70">Built from our standard Hill Country base rates.</p>
      </div>
      <div className="grid overflow-hidden rounded-ticket border-2 border-forest bg-surface md:grid-cols-5 lg:col-span-7">
        <div className="flex flex-col justify-center space-y-6 p-6 md:col-span-3 md:p-7">
          <label className="block text-xs font-semibold tracking-widest text-char/60">
            SERVICE
            <div className="relative mt-2">
              <select
                value={service}
                onChange={(e) => onServiceChange(e.target.value as ServiceId)}
                className="h-12 w-full appearance-none rounded-xl border border-tan bg-surface px-4 pr-10 text-base font-medium tracking-normal text-char focus:border-forest focus:outline-none"
              >
                {SERVICES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.homeLabel}
                  </option>
                ))}
              </select>
              <span aria-hidden className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-amber">
                ▾
              </span>
            </div>
          </label>
          <label className="block text-xs font-semibold tracking-widest text-char/60">
            {control.label}
            <input
              type="range"
              min={control.min}
              max={control.max}
              step={control.step}
              value={value}
              onChange={(e) => onValueChange(Number(e.target.value))}
              className="range-brand mt-4 w-full"
              style={{ ["--fill" as string]: `${fill}%` }}
              aria-valuetext={control.format(value)}
            />
            <div className="mt-2 flex justify-between text-sm font-normal tracking-normal text-char/60">
              <span>{control.minLabel}</span>
              <b className="text-forest">{control.format(value)}</b>
              <span>{control.maxLabel}</span>
            </div>
          </label>
        </div>
        <div className="flex flex-col justify-center border-t-2 border-dashed border-gold bg-forest p-6 text-cream md:col-span-2 md:border-t-0 md:border-l-2 md:p-7">
          <p className="eyebrow text-gold">ESTIMATE</p>
          <p className="mt-2 font-display text-4xl leading-tight" aria-live="polite">
            {formatRange(quote.low, quote.high, "-")}
          </p>
          <p className="text-sm text-cream/60">Est.</p>
          <p className="mt-6 rounded-lg bg-cream/10 p-3 text-sm">Ballpark only; Jenn confirms final quote</p>
          <Link
            to="/estimate"
            search={{ service, amount: value }}
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-gold hover:text-amber"
          >
            Book this job <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
