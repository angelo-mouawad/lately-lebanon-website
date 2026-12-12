"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { PublicBrandCard, PublicCategory } from "@latelylebanon/shared";
import { getMessages } from "@/i18n";
import { cn } from "@/lib/cn";
import { ChevronDownIcon } from "@/components/ui/icons";

const t = getMessages();

interface MenuItem {
  id: number;
  label: string;
  href: string;
  children?: { id: number; label: string; href: string }[];
}

/**
 * A link in the main navigation with a dropdown. Hovering or tabbing to it lists the items,
 * and pointing at an item with children shows them beside it.
 */
function NavMenu({
  label,
  href,
  allLabel,
  items,
  current,
  scroll,
}: {
  label: string;
  href: string;
  allLabel: string;
  items: MenuItem[];
  current: boolean;
  /** Long flat lists scroll inside the dropdown. Not for lists with flyouts, which the scroll would clip. */
  scroll?: boolean;
}) {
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
      // Touch screens have no hover: a tap on the link simply opens its page.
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
        href={href}
        aria-current={current ? "page" : undefined}
        onClick={close}
        className={cn("label link-underline py-1", current && "bg-[length:100%_1px]")}
      >
        {label}
      </Link>

      {open && items.length > 0 && (
        // The top padding keeps the pointer inside the menu on its way down.
        <div className="absolute top-full left-0 z-50 pt-4">
          <ul className={cn("w-64 border border-line-strong bg-paper py-2", scroll && "max-h-[calc(100dvh-10rem)] overflow-y-auto")}>
            <li onPointerEnter={() => setActiveId(null)} onFocus={() => setActiveId(null)}>
              <Link href={href} onClick={close} className="block px-5 py-2.5 text-body hover:bg-sand focus-visible:bg-sand">
                {allLabel}
              </Link>
            </li>
            {items.map((item) => {
              const active = activeId === item.id;
              const children = item.children ?? [];
              return (
                <li key={item.id} className="relative" onPointerEnter={() => setActiveId(item.id)} onFocus={() => setActiveId(item.id)}>
                  <Link
                    href={item.href}
                    onClick={close}
                    className={cn("flex items-center justify-between gap-3 px-5 py-2.5 text-body", active && "bg-sand text-terracotta")}
                  >
                    {item.label}
                    {children.length > 0 && <ChevronDownIcon aria-hidden className="size-4 shrink-0 -rotate-90 rtl:rotate-90" />}
                  </Link>
                  {active && children.length > 0 && (
                    <ul className="absolute -top-[9px] left-full w-56 border border-line-strong bg-paper py-2 rtl:right-full rtl:left-auto">
                      {children.map((child) => (
                        <li key={child.id}>
                          <Link
                            href={child.href}
                            onClick={close}
                            className="block px-5 py-2.5 text-body hover:bg-sand hover:text-terracotta focus-visible:bg-sand"
                          >
                            {child.label}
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

const shopLink = (slug: string) => `/shop?category=${slug}`;

/** The Shop link: categories, with sub categories beside them. */
export function ShopMenu({ categories, current }: { categories: PublicCategory[]; current: boolean }) {
  const items = categories.map((c) => ({
    id: c.id,
    label: c.name,
    href: shopLink(c.slug),
    children: c.children.map((child) => ({ id: child.id, label: child.name, href: shopLink(child.slug) })),
  }));
  return <NavMenu label={t.nav.shop} href="/shop" allLabel={t.nav.allProducts} items={items} current={current} />;
}

/** The Brands link: every brand, A to Z. */
export function BrandsMenu({ brands, current }: { brands: PublicBrandCard[]; current: boolean }) {
  const items = [...brands]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((b) => ({ id: b.id, label: b.name, href: `/brands/${b.slug}` }));
  return <NavMenu label={t.nav.brands} href="/brands" allLabel={t.nav.allBrands} items={items} current={current} scroll />;
}
