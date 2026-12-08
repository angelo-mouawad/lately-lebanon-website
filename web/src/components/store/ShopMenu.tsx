"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { PublicCategory } from "@latelylebanon/shared";
import { getMessages } from "@/i18n";
import { cn } from "@/lib/cn";
import { ChevronDownIcon } from "@/components/ui/icons";

const t = getMessages();

const shopLink = (slug: string) => `/shop?category=${slug}`;

/**
 * The Shop link in the main navigation. Hovering or tabbing to it lists the categories,
 * and pointing at a category shows its sub categories beside it.
 */
export function ShopMenu({ categories, current }: { categories: PublicCategory[]; current: boolean }) {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<number | null>(null);
  const trigger = useRef<HTMLAnchorElement>(null);

  function close() {
    setOpen(false);
    setActiveId(null);
  }

  return (
    <li
      className="relative"
      // Touch screens have no hover: a tap on Shop simply opens the shop.
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={close}
      onFocus={(e) => e.target.matches(":focus-visible") && setOpen(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && close()}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        trigger.current?.focus();
        close();
      }}
    >
      <Link
        ref={trigger}
        href="/shop"
        aria-current={current ? "page" : undefined}
        onClick={close}
        className={cn("label link-underline py-1", current && "bg-[length:100%_1px]")}
      >
        {t.nav.shop}
      </Link>

      {open && categories.length > 0 && (
        // The top padding keeps the pointer inside the menu on its way down.
        <div className="absolute top-full left-0 z-50 pt-4">
          <ul className="w-64 border border-line-strong bg-paper py-2">
            <li onPointerEnter={() => setActiveId(null)} onFocus={() => setActiveId(null)}>
              <Link href="/shop" onClick={close} className="block px-5 py-2.5 text-body hover:bg-sand focus-visible:bg-sand">
                {t.nav.allProducts}
              </Link>
            </li>
            {categories.map((c) => {
              const active = activeId === c.id;
              return (
                <li key={c.id} className="relative" onPointerEnter={() => setActiveId(c.id)} onFocus={() => setActiveId(c.id)}>
                  <Link
                    href={shopLink(c.slug)}
                    onClick={close}
                    className={cn("flex items-center justify-between gap-3 px-5 py-2.5 text-body", active && "bg-sand text-terracotta")}
                  >
                    {c.name}
                    {c.children.length > 0 && <ChevronDownIcon aria-hidden className="size-4 shrink-0 -rotate-90 rtl:rotate-90" />}
                  </Link>
                  {active && c.children.length > 0 && (
                    <ul className="absolute -top-[9px] left-full w-56 border border-line-strong bg-paper py-2 rtl:right-full rtl:left-auto">
                      {c.children.map((child) => (
                        <li key={child.id}>
                          <Link
                            href={shopLink(child.slug)}
                            onClick={close}
                            className="block px-5 py-2.5 text-body hover:bg-sand hover:text-terracotta focus-visible:bg-sand"
                          >
                            {child.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </li>
  );
}
