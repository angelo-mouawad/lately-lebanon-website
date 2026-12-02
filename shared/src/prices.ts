export interface PriceChange {
  /** "percent": value is a percentage such as 10 or -5. "amount": value is in cents. */
  mode: "percent" | "amount";
  value: number;
  /** Round the result to the nearest multiple of this many cents. 1 means no rounding. */
  roundToCents: number;
}

/** The new price, or null when the change would leave nothing to charge. */
export function changePrice(cents: number, { mode, value, roundToCents }: PriceChange): number | null {
  const raw = mode === "percent" ? Math.round((cents * Math.round(10000 + value * 100)) / 10000) : cents + Math.round(value);
  if (raw <= 0) return null;
  // Rounding never turns a small price into $0.
  return Math.max(Math.round(raw / roundToCents) * roundToCents, roundToCents);
}
