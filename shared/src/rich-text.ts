/**
 * Light formatting for product descriptions and brand stories. Text is stored as plain text
 * with [b], [i] and [u] markers, never HTML, so nothing a person types can run as code.
 */

export interface RichSegment {
  text: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
}

const MARKER = /\[(\/?)([biu])\]/g;

/** Splits marked text into runs that share the same formatting. Unclosed markers run to the end. */
export function parseRichText(value: string): RichSegment[] {
  const open = { b: 0, i: 0, u: 0 };
  const out: RichSegment[] = [];
  const push = (text: string) => {
    if (text) out.push({ text, bold: open.b > 0, italic: open.i > 0, underline: open.u > 0 });
  };
  let last = 0;
  for (const m of value.matchAll(MARKER)) {
    push(value.slice(last, m.index));
    const key = m[2] as "b" | "i" | "u";
    open[key] = Math.max(0, open[key] + (m[1] ? -1 : 1));
    last = m.index + m[0].length;
  }
  push(value.slice(last));
  return out;
}

/** Writes runs back to marked text, merging neighbours with the same formatting. */
export function serializeRichText(segments: RichSegment[]): string {
  const merged: RichSegment[] = [];
  for (const s of segments) {
    const prev = merged[merged.length - 1];
    if (prev && prev.bold === s.bold && prev.italic === s.italic && prev.underline === s.underline) prev.text += s.text;
    else if (s.text) merged.push({ ...s });
  }
  return merged
    .map((s) => {
      // Formatting on spaces or line breaks alone can't be seen, so it isn't kept.
      if (!s.text.trim()) return s.text;
      let out = s.text;
      if (s.underline) out = `[u]${out}[/u]`;
      if (s.italic) out = `[i]${out}[/i]`;
      if (s.bold) out = `[b]${out}[/b]`;
      return out;
    })
    .join("");
}

/** The text without formatting, for search engines, feeds and short previews. */
export function plainText(value: string): string {
  return value.replace(MARKER, "");
}

/** Runs grouped into paragraphs, which are separated by blank lines. */
export function richParagraphs(value: string): RichSegment[][] {
  const paragraphs: RichSegment[][] = [[]];
  for (const s of parseRichText(value.replace(/\r\n?/g, "\n"))) {
    s.text.split(/\n{2,}/).forEach((text, i) => {
      if (i > 0) paragraphs.push([]);
      if (text) paragraphs[paragraphs.length - 1]!.push({ ...s, text });
    });
  }
  return paragraphs.filter((p) => p.some((s) => s.text.trim()));
}
