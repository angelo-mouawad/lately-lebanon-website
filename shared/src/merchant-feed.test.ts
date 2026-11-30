import { describe, expect, it } from "vitest";
import { buildMerchantFeed, type FeedProduct } from "./merchant-feed";

const opts = { siteUrl: "https://latelylebanon.com/", storeName: "Lately Lebanon" };

const bag: FeedProduct = {
  id: 15,
  slug: "blush-bag-handmade",
  name: "Blush bag - Handmade",
  description: "Real crystal beads & gold chain <mini>.",
  brand: "A Line.signature",
  categoryPath: ["Bags & More"],
  tags: ["HandmadeBag", "crystal bag", "handmade bag"],
  images: ["https://api.latelylebanon.com/uploads/a-1600.webp", "https://api.latelylebanon.com/uploads/b-1600.webp"],
  compareAtCents: null,
  weightGrams: 350,
  variants: [{ id: 40, label: "", priceCents: 8500, stock: 2 }],
};

describe("buildMerchantFeed", () => {
  it("writes one item with the required fields", () => {
    const out = buildMerchantFeed([bag], opts);
    expect(out).toContain('<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">');
    expect(out).toContain("<g:id>15</g:id>");
    expect(out).toContain("<g:link>https://latelylebanon.com/products/blush-bag-handmade</g:link>");
    expect(out).toContain("<g:price>85.00 USD</g:price>");
    expect(out).toContain("<g:availability>in_stock</g:availability>");
    expect(out).toContain("<g:condition>new</g:condition>");
    expect(out).toContain("<g:identifier_exists>no</g:identifier_exists>");
    expect(out).toContain("<g:additional_image_link>https://api.latelylebanon.com/uploads/b-1600.webp</g:additional_image_link>");
    expect(out).toContain("<g:shipping_weight>350 g</g:shipping_weight>");
    expect(out).not.toContain("item_group_id");
  });

  it("escapes text so the XML stays valid", () => {
    const out = buildMerchantFeed([bag], opts);
    expect(out).toContain("Real crystal beads &amp; gold chain &lt;mini&gt;.");
    expect(out).toContain("<g:product_type>Bags &amp; More</g:product_type>");
  });

  it("turns tags into readable custom labels without duplicates", () => {
    const out = buildMerchantFeed([bag], opts);
    expect(out).toContain("<g:custom_label_0>Handmade Bag</g:custom_label_0>");
    expect(out).toContain("<g:custom_label_1>crystal bag</g:custom_label_1>");
    expect(out).toContain("<g:custom_label_2>handmade bag</g:custom_label_2>");
  });

  it("writes one item per variant, grouped, with sale prices", () => {
    const jam: FeedProduct = {
      ...bag,
      id: 7,
      slug: "jam",
      name: "Jam",
      compareAtCents: 1200,
      weightGrams: null,
      variants: [
        { id: 1, label: "250 g", priceCents: 1000, stock: 5 },
        { id: 2, label: "450 g", priceCents: 1500, stock: 0 },
      ],
    };
    const out = buildMerchantFeed([jam], opts);
    expect(out.match(/<item>/g)).toHaveLength(2);
    expect(out).toContain("<g:id>7-1</g:id>");
    expect(out).toContain("<g:item_group_id>7</g:item_group_id>");
    expect(out).toContain("<g:title>Jam - 250 g</g:title>");
    expect(out).toContain("<g:price>12.00 USD</g:price>");
    expect(out).toContain("<g:sale_price>10.00 USD</g:sale_price>");
    expect(out).toContain("<g:availability>out_of_stock</g:availability>");
    // The 450 g jar costs more than the old price, so it isn't shown as on sale.
    expect(out).toContain("<g:price>15.00 USD</g:price>");
  });

  it("skips products without a photo", () => {
    const out = buildMerchantFeed([{ ...bag, images: [] }], opts);
    expect(out).not.toContain("<item>");
  });
});
