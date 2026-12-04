import { describe, expect, it } from "vitest";
import { stockUpdateSchema } from "./schemas";

describe("stockUpdateSchema", () => {
  it("accepts new stock with the number it replaces", () => {
    expect(stockUpdateSchema.safeParse({ variants: [{ id: 1, stock: 5, expected: 3 }] }).success).toBe(true);
  });

  it("rejects negative or fractional stock", () => {
    expect(stockUpdateSchema.safeParse({ variants: [{ id: 1, stock: -1, expected: 3 }] }).success).toBe(false);
    expect(stockUpdateSchema.safeParse({ variants: [{ id: 1, stock: 1.5, expected: 3 }] }).success).toBe(false);
  });

  it("rejects an empty save and the same size twice", () => {
    expect(stockUpdateSchema.safeParse({ variants: [] }).success).toBe(false);
    const row = { id: 1, stock: 2, expected: 1 };
    expect(stockUpdateSchema.safeParse({ variants: [row, row] }).success).toBe(false);
  });
});
