import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function FieldLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("mb-2 text-xs font-semibold tracking-widest text-char/60 uppercase", className)}>{children}</p>;
}

/** Pill segmented control (Frequency in the mockup). */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full flex-wrap rounded-full border border-tan bg-cream p-1 text-sm">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-full px-4 py-1.5 transition-colors",
            o.value === value ? "bg-forest font-semibold text-cream" : "hover:text-forest",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Single-choice chips (Equipment in the mockup). */
export function ChipGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2 text-sm">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-full px-3 py-1.5 transition-colors",
            o.value === value ? "border-2 border-forest font-semibold text-forest" : "border border-tan hover:border-forest",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** On/off extra, same chip look with a check. */
export function ToggleChip({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-colors",
        checked ? "border-2 border-forest font-semibold text-forest" : "border border-tan hover:border-forest",
      )}
    >
      {checked && <Check className="h-3.5 w-3.5" />}
      {label}
    </button>
  );
}

export function RangeField({
  title,
  display,
  min,
  max,
  step,
  value,
  onChange,
  minLabel,
  maxLabel,
}: {
  title: string;
  display: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
  minLabel: string;
  maxLabel: string;
}) {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-lg text-forest">{title}</h2>
        <span className="font-display text-2xl text-char" aria-live="polite">
          {display}
        </span>
      </div>
      <input
        type="range"
        aria-label={title}
        aria-valuetext={display}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="range-brand mt-5 w-full"
        style={{ ["--fill" as string]: `${fill}%` }}
      />
      <div className="mt-2 flex justify-between text-xs text-char/50">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
    </div>
  );
}

export function FieldError({ id, message }: { id: string; message?: string | undefined }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-xs font-medium text-destructive">
      {message}
    </p>
  );
}
