export function toCentsFromQtyPrice(quantity: number, unitPriceCents: number): number {
  return Math.round(quantity * unitPriceCents);
}

export function vatCents(subtotalCents: number, vatPercent: number): number {
  return Math.round(subtotalCents * vatPercent / 100);
}
