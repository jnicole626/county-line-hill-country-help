import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatMoney,
  SERVICES,
  SCHEDULED_HOURLY_OPTIONS,
  STANDARD_BID_OPTIONS,
  standardBidQuote,
  type PricingMode,
  type ServiceId,
} from "@/lib/pricing";
import type { ItemDraft } from "./validation";
import { Field, selectClass } from "./shared";
import { scheduledHourlyRows, standardBidRows } from "./bid-generator-helpers";

export function BidGenerator({
  rows,
  setRows,
}: {
  rows: ItemDraft[];
  setRows: (rows: ItemDraft[]) => void;
}) {
  const [service, setService] = useState<ServiceId>("lawn");
  const [mode, setMode] = useState<PricingMode>("fixed-project");
  const [daysPerWeek, setDaysPerWeek] = useState("2");
  const [hoursPerDay, setHoursPerDay] = useState("4");
  const options = useMemo(
    () => STANDARD_BID_OPTIONS.filter((option) => option.service === service),
    [service],
  );
  const [optionId, setOptionId] = useState(options[0]?.id ?? "");
  const selected = options.find((option) => option.id === optionId) ?? options[0];
  const hourlyOption = SCHEDULED_HOURLY_OPTIONS.find((option) => option.service === service);
  const [hourlyRate, setHourlyRate] = useState(String(hourlyOption?.defaultRate ?? 65));

  const changeService = (value: ServiceId) => {
    setService(value);
    const next = STANDARD_BID_OPTIONS.find((option) => option.service === value);
    setOptionId(next?.id ?? "");
    const nextHourly = SCHEDULED_HOURLY_OPTIONS.find((option) => option.service === value);
    setHourlyRate(String(nextHourly?.defaultRate ?? 65));
  };

  return (
    <div className="rounded-xl border border-gold/60 bg-gold/10 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow text-pine">Bid generator</p>
          <h4 className="mt-1 font-semibold text-forest">Choose how this customer is priced</h4>
          <p className="mt-1 max-w-2xl text-sm text-char/65">
            Use a flat project price for one-time work, or scheduled hourly when a customer stays on
            the calendar. Either way, materials remain separate and editable below.
          </p>
        </div>
        {mode === "fixed-project" && selected && (
          <div className="rounded-lg bg-surface px-3 py-2 text-right text-sm">
            <span className="block text-xs text-char/60">Standard subtotal</span>
            <strong className="text-pine">
              {formatMoney(standardBidQuote(selected).subtotal)}
            </strong>
          </div>
        )}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)_auto] sm:items-end">
        <Field label="Pricing method">
          <select
            className={selectClass}
            value={mode}
            onChange={(event) => setMode(event.target.value as PricingMode)}
          >
            <option value="fixed-project">Flat-rate project</option>
            <option value="scheduled-hourly">Scheduled hourly customer</option>
          </select>
        </Field>
        <Field label="Job category">
          <select
            className={selectClass}
            value={service}
            onChange={(event) => changeService(event.target.value as ServiceId)}
          >
            {SERVICES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.estimateLabel}
              </option>
            ))}
          </select>
        </Field>
        {mode === "fixed-project" ? (
          <Field label="Standard price point">
            <select
              className={selectClass}
              value={selected?.id ?? ""}
              onChange={(event) => setOptionId(event.target.value)}
            >
              {options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <Field label="Hourly rate ($/hr)">
            <input
              className={selectClass}
              inputMode="decimal"
              value={hourlyRate}
              onChange={(event) => setHourlyRate(event.target.value)}
            />
          </Field>
        )}
        <Button
          type="button"
          variant="outline"
          disabled={mode === "fixed-project" ? !selected : !hourlyOption}
          onClick={() => {
            if (mode === "fixed-project" && selected) {
              setRows([...rows, ...standardBidRows(selected)]);
            }
            if (mode === "scheduled-hourly" && hourlyOption) {
              setRows([
                ...rows,
                ...scheduledHourlyRows(
                  hourlyOption,
                  Number(daysPerWeek),
                  Number(hoursPerDay),
                  Number(hourlyRate),
                ),
              ]);
            }
          }}
        >
          <Plus className="h-4 w-4" />
          {mode === "fixed-project" ? "Add project price" : "Add schedule"}
        </Button>
      </div>
      {mode === "scheduled-hourly" && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Days per week">
            <input
              className={selectClass}
              type="number"
              min="1"
              max="7"
              step="1"
              value={daysPerWeek}
              onChange={(event) => setDaysPerWeek(event.target.value)}
            />
          </Field>
          <Field label="Hours per scheduled day">
            <input
              className={selectClass}
              type="number"
              min="0.25"
              max="24"
              step="0.25"
              value={hoursPerDay}
              onChange={(event) => setHoursPerDay(event.target.value)}
            />
          </Field>
          <p className="text-xs text-char/65 sm:col-span-2">
            The added line bills weekly scheduled hours. Add materials separately. The customer can
            remain on a recurring schedule without turning Jerm&apos;s speed into a discount.
          </p>
        </div>
      )}
    </div>
  );
}
