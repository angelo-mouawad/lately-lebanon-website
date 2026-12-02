import { describe, expect, it } from "vitest";
import { buildMerchantFeed } from "./merchant-feed";
import { parseRichText, plainText, richParagraphs, serializeRichText } from "./rich-text";
import { excerpt } from "./text";

describe("rich text", () => {
  it("leaves plain text alone, including brackets and HTML", () => {
    const text = "Size [large] <b>x</b> & 2*3\nnext line";
    expect(serializeRichText(parseRichText(text))).toBe(text);
    expect(plainText(text)).toBe(text);
  });

  it("reads and writes nested formatting", () => {
    const text = "Plain [b]bold [/b][b][i]both[/i][/b] [u]under[/u]";
    expect(parseRichText(text)).toEqual([
      { text: "Plain ", bold: false, italic: false, underline: false },
      { text: "bold ", bold: true, italic: false, underline: false },
      { text: "both", bold: true, italic: true, underline: false },
      { text: " ", bold: false, italic: false, underline: false },
      { text: "under", bold: false, italic: false, underline: true },
    ]);
    expect(serializeRichText(parseRichText(text))).toBe(text);
  });

  it("copes with missing or extra closing markers", () => {
    expect(plainText("[b]a[/i]b[/b][/b]")).toBe("ab");
    expect(parseRichText("a[/b]b").every((s) => !s.bold)).toBe(true);
  });

  it("keeps formatting that spans paragraphs", () => {
    const paras = richParagraphs("[b]one\n\ntwo[/b]\nthree");
    expect(paras).toHaveLength(2);
    expect(paras[1]!.map((s) => [s.text, s.bold])).toEqual([["two", true], ["\nthree", false]]);
  });

  it("never reaches search results or the product feed", () => {
    expect(excerpt("[b]Hand[/b]made soap")).toBe("Handmade soap");
    const xml = buildMerchantFeed(
      [{ id: 1, slug: "a", name: "A", description: "[b]Bold[/b] text", brand: "B", categoryPath: [], tags: [], images: ["x"], compareAtCents: null, weightGrams: null, variants: [{ id: 1, label: "", priceCents: 100, stock: 1 }] }],
      { siteUrl: "https://x.com", storeName: "X" },
    );
    expect(xml).toContain("<g:description>Bold text</g:description>");
  });
});
