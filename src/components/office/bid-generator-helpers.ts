import { standardBidQuote, type StandardBidOption } from "@/lib/pricing";
import type { ItemDraft } from "./validation";

export function standardBidRows(option: StandardBidOption): ItemDraft[] {
  return standardBidQuote(option).lines.map((line) => ({
    description: line.label,
    price: line.amount.toFixed(2),
    qty: "1",
    date: "",
  }));
}
