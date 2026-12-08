import { describe, expect, it } from "vitest";
import { heroTileSchema, settingsSchema } from "./schemas";

const tile = { heading: "Handcrafted Elegance.", text: "Artisan bags.", linkLabel: "Shop Fashion", href: "/shop?category=bags" };

describe("home page cards", () => {
  it("accepts links to pages on the site and https links", () => {
    expect(heroTileSchema.safeParse(tile).success).toBe(true);
    expect(heroTileSchema.safeParse({ ...tile, href: "https://instagram.com/latelylebanon" }).success).toBe(true);
  });

  it("refuses other links", () => {
    for (const href of ["//evil.example", "javascript:alert(1)", "http://example.com", "shop"]) {
      expect(heroTileSchema.safeParse({ ...tile, href }).success).toBe(false);
    }
  });

  it("allows at most two cards and defaults to none", () => {
    const base = { storeName: "Lately Lebanon", contactEmail: "info@latelylebanon.com", announcementActive: false, heroHeading: "Hi", featuredBrandIds: [], featuredProductIds: [] };
    expect(settingsSchema.parse(base).heroTiles).toEqual([]);
    expect(settingsSchema.safeParse({ ...base, heroTiles: [tile, tile, tile] }).success).toBe(false);
  });
});
