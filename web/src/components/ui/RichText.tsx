import type { ReactNode } from "react";
import { richParagraphs, type RichSegment } from "@latelylebanon/shared";
import { cn } from "@/lib/cn";

function Segment({ s }: { s: RichSegment }) {
  let node: ReactNode = s.text;
  if (s.underline) node = <u className="underline-offset-2">{node}</u>;
  if (s.italic) node = <em>{node}</em>;
  if (s.bold) node = <strong className="font-semibold">{node}</strong>;
  return node;
}

/** Shows a product description or brand story with its bold, italic and underlined words. */
export function RichText({ value, className }: { value: string; className?: string }) {
  return (
    <div className={cn("prose-ll whitespace-pre-line", className)}>
      {richParagraphs(value).map((segments, i) => (
        <p key={i}>
          {segments.map((s, j) => (
            <Segment key={j} s={s} />
          ))}
        </p>
      ))}
    </div>
  );
}
