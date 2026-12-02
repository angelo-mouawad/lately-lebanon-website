"use client";

import { useEffect, useRef, useState } from "react";
import { parseRichText, serializeRichText, type RichSegment } from "@latelylebanon/shared";
import { cn } from "@/lib/cn";
import { useField } from "@/components/ui/Field";

type Command = "bold" | "italic" | "underline";
type Format = Omit<RichSegment, "text">;

const BUTTONS: { command: Command; label: string; letter: string; className: string }[] = [
  { command: "bold", label: "Bold", letter: "B", className: "font-bold" },
  { command: "italic", label: "Italic", letter: "I", className: "font-serif italic" },
  { command: "underline", label: "Underline", letter: "U", className: "underline underline-offset-2" },
];

const TAGS: Record<string, Partial<Format>> = {
  B: { bold: true },
  STRONG: { bold: true },
  I: { italic: true },
  EM: { italic: true },
  U: { underline: true },
};

const BLOCKS = new Set(["DIV", "P", "LI", "UL", "OL"]);

/** Reads what's on screen back into marked text. Anything but bold, italic and underline is dropped. */
function readEditor(root: HTMLElement): string {
  const out: RichSegment[] = [];
  const add = (text: string, f: Format) => {
    if (text) out.push({ text, ...f });
  };
  const walk = (node: Node, f: Format) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        add((child.textContent ?? "").replace(/ /g, " "), f);
      } else if (child instanceof HTMLElement) {
        if (child.tagName === "BR") {
          add("\n", f);
          continue;
        }
        // Browsers sometimes wrap a new line in a block instead of using a line break.
        if (BLOCKS.has(child.tagName) && out.length && !out[out.length - 1]!.text.endsWith("\n")) add("\n", f);
        walk(child, { ...f, ...TAGS[child.tagName] });
      }
    }
  };
  walk(root, { bold: false, italic: false, underline: false });
  return serializeRichText(out).trimEnd();
}

/** Builds the editor's content with DOM nodes, so saved text is never treated as HTML. */
function fillEditor(root: HTMLElement, value: string) {
  const nodes: Node[] = [];
  for (const s of parseRichText(value.replace(/\r\n?/g, "\n"))) {
    s.text.split("\n").forEach((line, i) => {
      if (i > 0) nodes.push(document.createElement("br"));
      if (!line) return;
      let node: Node = document.createTextNode(line);
      for (const tag of [s.underline && "u", s.italic && "i", s.bold && "b"]) {
        if (!tag) continue;
        const wrapper = document.createElement(tag);
        wrapper.append(node);
        node = wrapper;
      }
      nodes.push(node);
    });
  }
  root.replaceChildren(...nodes);
}

/** A text box with bold, italic and underline buttons. Works inside a Field like a Textarea. */
export function RichTextEditor({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  const field = useField();
  const box = useRef<HTMLDivElement>(null);
  const lastEmitted = useRef<string | null>(null);
  const [active, setActive] = useState<Record<Command, boolean>>({ bold: false, italic: false, underline: false });

  // Only redraw when the value changed from outside, so typing never moves the cursor.
  useEffect(() => {
    if (!box.current || value === lastEmitted.current) return;
    fillEditor(box.current, value);
    lastEmitted.current = value;
  }, [value]);

  useEffect(() => {
    function onSelection() {
      if (!box.current?.contains(document.getSelection()?.anchorNode ?? null)) return;
      setActive({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
      });
    }
    document.addEventListener("selectionchange", onSelection);
    return () => document.removeEventListener("selectionchange", onSelection);
  }, []);

  function emit() {
    if (!box.current) return;
    const next = readEditor(box.current);
    if (next === lastEmitted.current) return;
    lastEmitted.current = next;
    onChange(next);
  }

  function run(command: Command) {
    box.current?.focus();
    document.execCommand("styleWithCSS", false, "false");
    document.execCommand(command);
    setActive((a) => ({ ...a, [command]: document.queryCommandState(command) }));
    emit();
  }

  return (
    <div className={cn("border bg-paper focus-within:border-ink", field?.invalid ? "border-danger" : "border-line-strong")}>
      <div role="toolbar" aria-label={`${label} formatting`} className="flex gap-1 border-b border-line p-1">
        {BUTTONS.map((b) => (
          <button
            key={b.command}
            type="button"
            title={b.label}
            aria-label={b.label}
            aria-pressed={active[b.command]}
            // Keeps the chosen words selected while the button is pressed.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run(b.command)}
            className={cn("size-9 text-[15px]", b.className, active[b.command] ? "bg-ink text-paper" : "hover:bg-sand")}
          >
            {b.letter}
          </button>
        ))}
      </div>
      <div
        ref={box}
        id={field?.id}
        role="textbox"
        tabIndex={0}
        aria-multiline="true"
        aria-label={label}
        aria-describedby={field?.describedBy}
        aria-invalid={field?.invalid || undefined}
        contentEditable
        suppressContentEditableWarning
        onInput={emit}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
          e.preventDefault();
          document.execCommand("insertLineBreak");
        }}
        onPaste={(e) => {
          // Pasted text keeps its words but not the look of the place it came from.
          e.preventDefault();
          document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
        }}
        onDrop={(e) => e.preventDefault()}
        className="max-h-96 min-h-36 overflow-y-auto px-3 py-2.5 text-[15px] leading-relaxed break-words whitespace-pre-wrap focus:outline-none"
      />
    </div>
  );
}
