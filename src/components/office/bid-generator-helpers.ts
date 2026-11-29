import {
  standardBidQuote,
  type ScheduledHourlyOption,
  type StandardBidOption,
} from "@/lib/pricing";
import type { ItemDraft } from "./validation";

export function standardBidRows(option: StandardBidOption): ItemDraft[] {
  return standardBidQuote(option).lines.map((line) => ({
    description: line.label,
    price: line.amount.toFixed(2),
    qty: "1",
    date: "",
  }));
}

export function scheduledHourlyRows(
  option: ScheduledHourlyOption,
  daysPerWeek: number,
  hoursPerDay: number,
  hourlyRate: number,
): ItemDraft[] {
  const days = Math.max(1, Math.min(7, Math.round(daysPerWeek)));
  const hours = Math.max(0.25, Math.min(24, hoursPerDay));
  const rate = Math.max(0, hourlyRate);
  const weeklyHours = days * hours;
  return [
    {
      description: `${option.label} · ${days} day${days === 1 ? "" : "s"}/week · ${hours} hr/day (scheduled hourly)`,
      price: rate.toFixed(2),
      qty: weeklyHours.toFixed(2).replace(/\.00$/, ""),
      date: "",
    },
  ];
}
