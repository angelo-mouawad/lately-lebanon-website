import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { CloseIcon } from "./icons";

const chip = "inline-flex h-8 items-center gap-2 border border-transparent bg-sand-deep px-3 text-sm text-ink transition-colors duration-150";

/** A small square tag. Removable chips show an x and remove themselves when pressed. */
export function Chip({ children, onRemove, removeLabel, className }: { children: ReactNode; onRemove?: () => void; removeLabel?: string; className?: string }) {
  if (!onRemove) return <span className={cn(chip, className)}>{children}</span>;
  return (
    <button type="button" onClick={onRemove} aria-label={removeLabel} className={cn(chip, "hover:border-ink", className)}>
      {children}
      <CloseIcon className="size-3.5" />
    </button>
  );
}

/** A chip that links somewhere, for quick links like popular searches. */
export function ChipLink({ href, children, className, onClick }: { href: string; children: ReactNode; className?: string; onClick?: () => void }) {
  return (
    <Link href={href} onClick={onClick} className={cn(chip, "hover:border-ink", className)}>
      {children}
    </Link>
  );
}
