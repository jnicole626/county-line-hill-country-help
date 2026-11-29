import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatMoney,
  getService,
  SERVICES,
  STANDARD_BID_OPTIONS,
  standardBidQuote,
  type ServiceId,
} from "@/lib/pricing";
import type { ItemDraft } from "./validation";
import { Field, selectClass } from "./shared";

export function BidGenerator({
  rows,
  setRows,
}: {
  rows: ItemDraft[];
  setRows: (rows: ItemDraft[]) => void;
}) {
  const [service, setService] = useState<ServiceId>("lawn");
  const options = useMemo(
    () => STANDARD_BID_OPTIONS.filter((option) => option.service === service),
    [service],
  );
  const [optionId, setOptionId] = useState(options[0]?.id ?? "");
  const selected = options.find((option) => option.id === optionId) ?? options[0];

  const changeService = (value: ServiceId) => {
    setService(value);
    const next = STANDARD_BID_OPTIONS.find((option) => option.service === value);
    setOptionId(next?.id ?? "");
  };

  return (
    <div className="rounded-xl border border-gold/60 bg-gold/10 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow text-pine">Standard bid generator</p>
          <h4 className="mt-1 font-semibold text-forest">Start from an official price point</h4>
          <p className="mt-1 max-w-2xl text-sm text-char/65">
            Choose a repeatable job price, add its calculated lines, then adjust the description,
            quantity, or price below for the customer&apos;s confirmed scope.
          </p>
        </div>
        {selected && (
          <div className="rounded-lg bg-surface px-3 py-2 text-right text-sm">
            <span className="block text-xs text-char/60">Standard subtotal</span>
            <strong className="text-pine">
              {formatMoney(standardBidQuote(selected).subtotal)}
            </strong>
          </div>
        )}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)_auto] sm:items-end">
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
        <Button
          type="button"
          variant="outline"
          disabled={!selected}
          onClick={() => {
            if (selected) setRows([...rows, ...standardBidRows(selected)]);
          }}
        >
          <Plus className="h-4 w-4" />
          Add price point
        </Button>
      </div>
    </div>
  );
}
