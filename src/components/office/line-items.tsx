import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { docTotals, depositCents, formatMoney } from "@/lib/documents";
import { blankItem, validateItems } from "./validation";
import type { ItemDraft } from "./validation";
import { Field, TextField } from "./shared";
import { BidGenerator } from "./bid-generator";

export function LineItemsEditor({
  rows,
  setRows,
  tax,
  setTax,
  estimate = false,
}: {
  rows: ItemDraft[];
  setRows: (rows: ItemDraft[]) => void;
  tax: string;
  setTax: (value: string) => void;
  estimate?: boolean;
}) {
  const update = (index: number, key: keyof ItemDraft, value: string) =>
    setRows(rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  let totals: ReturnType<typeof docTotals> | null = null;
  try {
    const valid = validateItems(rows, tax);
    totals = docTotals(valid.items, valid.taxRate);
  } catch {
    /* Invalid drafts deliberately do not display an invented total. */
  }
  return (
    <div className="space-y-4">
      {estimate && <BidGenerator rows={rows} setRows={setRows} />}
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-forest">Line items</h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setRows([...rows, blankItem()])}
        >
          <Plus className="h-4 w-4" />
          Add item
        </Button>
      </div>
      {rows.map((row, index) => (
        <div key={index} className="space-y-3 rounded-xl border border-tan bg-cream/40 p-3">
          <div className="flex items-center justify-between">
            <span className="eyebrow text-pine">Item {index + 1}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Remove line ${index + 1}`}
              onClick={() => setRows(rows.filter((_, i) => i !== index))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
          <Field label="Description">
            <Input
              value={row.description}
              required
              maxLength={1000}
              onChange={(e) => update(index, "description", e.target.value)}
              className="bg-surface"
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Unit price ($)">
              <Input
                value={row.price}
                inputMode="decimal"
                required
                placeholder="0.00"
                onChange={(e) => update(index, "price", e.target.value)}
                className="bg-surface"
              />
            </Field>
            <Field label="Quantity">
              <Input
                value={row.qty}
                inputMode="decimal"
                required
                onChange={(e) => update(index, "qty", e.target.value)}
                className="bg-surface"
              />
            </Field>
            <TextField
              label="Service date (optional)"
              type="date"
              value={row.date}
              onChange={(value) => update(index, "date", value)}
            />
          </div>
        </div>
      ))}
      <TextField
        label="Tax (%)"
        value={tax}
        onChange={setTax}
        required
        hint="Enter the applicable rate. No tax rate is assumed."
      />
      {totals ? (
        <dl className="ml-auto max-w-sm space-y-2 rounded-xl bg-forest p-4 text-sm text-cream">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{formatMoney(totals.subtotalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Tax</dt>
            <dd>{formatMoney(totals.taxCents)}</dd>
          </div>
          <div className="flex justify-between border-t border-cream/20 pt-2 font-semibold">
            <dt>Total</dt>
            <dd>{formatMoney(totals.totalCents)}</dd>
          </div>
          {estimate && (
            <div className="flex justify-between text-gold">
              <dt>Required deposit (50%)</dt>
              <dd>{formatMoney(depositCents(totals.totalCents, 50))}</dd>
            </div>
          )}
        </dl>
      ) : (
        <p className="text-xs text-char/60">Complete valid line items and tax to see totals.</p>
      )}
    </div>
  );
}
