import { describe, expect, it } from "vitest";
import { changePrice } from "./prices";
import { priceUpdateSchema } from "./schemas";

describe("changePrice", () => {
  it("applies percentages in both directions", () => {
    expect(changePrice(1000, { mode: "percent", value: 10, roundToCents: 1 })).toBe(1100);
    expect(changePrice(1999, { mode: "percent", value: -12.5, roundToCents: 1 })).toBe(1749);
  });

  it("applies dollar amounts", () => {
    expect(changePrice(1000, { mode: "amount", value: 250, roundToCents: 1 })).toBe(1250);
    expect(changePrice(1000, { mode: "amount", value: -250, roundToCents: 1 })).toBe(750);
  });

  it("rounds without ever reaching zero", () => {
    expect(changePrice(1070, { mode: "percent", value: 5, roundToCents: 50 })).toBe(1100);
    expect(changePrice(1070, { mode: "percent", value: 5, roundToCents: 100 })).toBe(1100);
    expect(changePrice(30, { mode: "percent", value: -10, roundToCents: 100 })).toBe(100);
  });

  it("refuses to make something free", () => {
    expect(changePrice(1000, { mode: "percent", value: -100, roundToCents: 1 })).toBeNull();
    expect(changePrice(1000, { mode: "amount", value: -1000, roundToCents: 1 })).toBeNull();
  });
});

describe("priceUpdateSchema", () => {
  const row = { id: 1, priceCents: 1000, compareAtCents: null, variants: [] };

  it("accepts prices and sizes that follow the product's price", () => {
    expect(priceUpdateSchema.safeParse({ products: [{ ...row, variants: [{ id: 2, priceCents: null }] }] }).success).toBe(true);
  });

  it("rejects an old price that isn't higher, a missing price and $0", () => {
    expect(priceUpdateSchema.safeParse({ products: [{ ...row, compareAtCents: 1000 }] }).success).toBe(false);
    expect(priceUpdateSchema.safeParse({ products: [{ ...row, priceCents: null }] }).success).toBe(false);
    expect(priceUpdateSchema.safeParse({ products: [{ ...row, priceCents: 0 }] }).success).toBe(false);
  });

  it("rejects the same product twice", () => {
    expect(priceUpdateSchema.safeParse({ products: [row, row] }).success).toBe(false);
  });
});
