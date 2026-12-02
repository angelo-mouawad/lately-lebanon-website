import { plainText } from "./rich-text";

/**
 * Google Merchant Center product feed (RSS 2.0 with the g: namespace).
 * One item per variant, grouped with item_group_id when a product has several, so Shopping
 * ads and free listings show the right price and stock for each size or colour.
 * Spec: https://support.google.com/merchants/answer/7052112
 */

export interface FeedProduct {
  id: number;
  slug: string;
  name: string;
  description: string;
  brand: string;
  /** Category names from the top level down, for example ["Bags & More"]. */
  categoryPath: string[];
  tags: string[];
  /** Full-size photo URLs, first one is the main photo. */
  images: string[];
  /** The crossed-out "old" price, when the product is on sale. */
  compareAtCents: number | null;
  weightGrams: number | null;
  variants: { id: number; label: string; priceCents: number; stock: number }[];
}

export interface FeedOptions {
  siteUrl: string;
  storeName: string;
  currency?: string;
}

const xml = (s: string) =>
  s
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const money = (cents: number, currency: string) => `${(cents / 100).toFixed(2)} ${currency}`;

/** "HandmadeBag" becomes "Handmade Bag". */
const tagToWords = (tag: string) => tag.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/\s+/g, " ").trim();

/** Plain text for the feed: no blank-line runs, at most 5000 characters (Google's limit). */
function plainDescription(text: string, fallback: string): string {
  const clean = plainText(text).replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim() || fallback;
  return clean.length > 5000 ? `${clean.slice(0, 4997)}...` : clean;
}

const el = (name: string, value: string | number | null | undefined) =>
  value === null || value === undefined || value === "" ? "" : `      <g:${name}>${xml(String(value))}</g:${name}>\n`;

export function buildMerchantFeed(products: FeedProduct[], opts: FeedOptions): string {
  const currency = opts.currency ?? "USD";
  const site = opts.siteUrl.replace(/\/$/, "");
  const items: string[] = [];

  for (const p of products) {
    if (p.images.length === 0 || p.variants.length === 0) continue; // Google rejects items without a photo or price.
    const grouped = p.variants.length > 1;
    const link = `${site}/products/${p.slug}`;
    const productType = p.categoryPath.join(" > ");
    const labels = [...new Set(p.tags.map(tagToWords).filter(Boolean))].slice(0, 5);
    const description = plainDescription(p.description, `${p.name} by ${p.brand}`);

    for (const v of p.variants) {
      const onSale = p.compareAtCents != null && p.compareAtCents > v.priceCents;
      const title = (grouped && v.label ? `${p.name} - ${v.label}` : p.name).slice(0, 150);
      items.push(
        "    <item>\n" +
          el("id", grouped ? `${p.id}-${v.id}` : String(p.id)) +
          (grouped ? el("item_group_id", String(p.id)) : "") +
          el("title", title) +
          el("description", description) +
          el("link", link) +
          el("image_link", p.images[0]) +
          p.images.slice(1, 11).map((u) => el("additional_image_link", u)).join("") +
          el("availability", v.stock > 0 ? "in_stock" : "out_of_stock") +
          el("price", money(onSale ? p.compareAtCents! : v.priceCents, currency)) +
          (onSale ? el("sale_price", money(v.priceCents, currency)) : "") +
          el("brand", p.brand) +
          el("condition", "new") +
          el("identifier_exists", "no") +
          el("product_type", productType) +
          (p.weightGrams ? el("shipping_weight", `${p.weightGrams} g`) : "") +
          labels.map((l, i) => el(`custom_label_${i}`, l.slice(0, 100))).join("") +
          "    </item>",
      );
    }
  }

  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n` +
    `  <channel>\n` +
    `    <title>${xml(opts.storeName)}</title>\n` +
    `    <link>${xml(site)}</link>\n` +
    `    <description>${xml(`${opts.storeName} product feed`)}</description>\n` +
    (items.length ? `${items.join("\n")}\n` : "") +
    `  </channel>\n` +
    `</rss>\n`
  );
}
