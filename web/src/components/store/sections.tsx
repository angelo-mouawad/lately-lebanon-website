import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { plainText, type PublicBrandCard, type PublicProductCard } from "@latelylebanon/shared";
import { fmt, getMessages } from "@/i18n";
import { cn } from "@/lib/cn";
import { ArrowRightIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/Skeleton";
import { ProductCard } from "./ProductCard";
import { WishlistButton } from "./WishlistButton";

/*
 * The storefront's shared layout pieces. Every page is built from these so titles, spacing and
 * dividers follow the same rules (DESIGN.md).
 */

/** Page width container used across the storefront. */
export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10", className)}>{children}</div>;
}

/** The top of every page: optional kicker, the page's only h1, and an optional lead sentence. */
export function PageHeader({
  kicker,
  title,
  intro,
  children,
  className,
}: {
  kicker?: ReactNode;
  title: ReactNode;
  intro?: ReactNode;
  /** Extra content under the title, such as a search box. */
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex max-w-3xl flex-col gap-4 pt-10 pb-10 lg:pt-14 lg:pb-12", className)}>
      {kicker && <p className="label text-terracotta">{kicker}</p>}
      <h1 className="font-serif text-title text-balance">{title}</h1>
      {intro && <p className="max-w-2xl text-lead text-ink-soft">{intro}</p>}
      {children}
    </header>
  );
}

/** A block of a page. Sections are separated by whitespace only. */
export function Section({ children, className, ...props }: { children: ReactNode; className?: string; "aria-labelledby"?: string }) {
  return (
    <section className={cn("pb-20 lg:pb-24", className)} {...props}>
      {children}
    </section>
  );
}

/** A section title: an ink rule above it, an optional lead and an optional link on the right. */
export function SectionHeading({
  id,
  kicker,
  title,
  href,
  linkLabel,
  intro,
  external,
  as: Tag = "h2",
}: {
  id?: string;
  kicker?: string;
  title: string;
  href?: string;
  linkLabel?: string;
  intro?: string;
  /** Opens the link in a new tab, for links that leave the site. */
  external?: boolean;
  as?: "h2" | "h3";
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 border-t border-ink pt-5 sm:flex-row sm:items-end sm:justify-between lg:mb-10">
      <div className="flex max-w-2xl flex-col gap-2">
        {kicker && <p className="label text-terracotta">{kicker}</p>}
        <Tag id={id} className="font-serif text-heading">
          {title}
        </Tag>
        {intro && <p className="text-body text-ink-soft">{intro}</p>}
      </div>
      {href && linkLabel && (
        <Link
          href={href}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="label link-underline inline-flex shrink-0 items-center gap-2 self-start py-1 sm:self-auto"
        >
          {linkLabel} <ArrowRightIcon className="size-4 flip-rtl" />
        </Link>
      )}
    </div>
  );
}

/** A paper surface with a hairline edge, for summaries, notes and boxed content. */
export function Panel({ children, className, as: Tag = "div" }: { children: ReactNode; className?: string; as?: "div" | "section" | "aside" }) {
  return <Tag className={cn("border border-line bg-paper p-6", className)}>{children}</Tag>;
}

/** What a list shows when it has nothing in it. */
export function EmptyState({ title, text, children }: { title: string; text?: ReactNode; children?: ReactNode }) {
  return (
    <Panel className="flex flex-col items-start gap-3 px-6 py-10 sm:px-10">
      <p className="font-serif text-subheading">{title}</p>
      {text && <p className="max-w-xl text-body text-muted">{text}</p>}
      {children && <div className="mt-3 flex flex-wrap gap-3">{children}</div>}
    </Panel>
  );
}

export function ProductGrid({
  products,
  priorityCount = 0,
  columns = 4,
}: {
  products: PublicProductCard[];
  priorityCount?: number;
  /** Columns on large screens: 3 next to a sidebar, 4 full width. */
  columns?: 3 | 4;
}) {
  return (
    <ul className={productGridClass(columns)}>
      {products.map((p, i) => (
        <li key={p.id}>
          <ProductCard product={p} priority={i < priorityCount} action={<WishlistButton product={p} />} />
        </li>
      ))}
    </ul>
  );
}

export const productGridClass = (columns: 3 | 4 = 4) =>
  cn("grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6", columns === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4");

/** The outline of a product grid while it loads. */
export function ProductGridSkeleton({ count = 8, columns = 4 }: { count?: number; columns?: 3 | 4 }) {
  return (
    <div className={productGridClass(columns)} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-3">
          <Skeleton className="aspect-4/5 w-full" />
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-12" />
        </div>
      ))}
    </div>
  );
}

/** A brand with its cover, logo, story and product count. Same card on the home page and the brands page. */
export function BrandCard({ brand, sizes }: { brand: PublicBrandCard; sizes: string }) {
  const t = getMessages();
  return (
    <Link href={`/brands/${brand.slug}`} className="group flex h-full flex-col gap-4">
      <div className="relative aspect-3/2 overflow-hidden bg-sand-deep">
        {brand.cover && (
          <Image src={brand.cover.lg} alt="" fill sizes={sizes} className="object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
        )}
      </div>
      <div className="flex items-center gap-3">
        {brand.logo && (
          <div className="relative size-10 shrink-0 border border-line bg-paper">
            <Image src={brand.logo.sm} alt="" fill sizes="40px" className="object-cover" />
          </div>
        )}
        <h3 className="min-w-0 font-serif text-subheading break-words">
          <span className="link-underline">{brand.name}</span>
        </h3>
      </div>
      <p className="line-clamp-3 text-body text-ink-soft">{plainText(brand.story)}</p>
      <p className="label mt-auto border-t border-line pt-3 text-muted">
        {brand.productCount === 1 ? t.brands.productsOne : fmt(t.brands.products, { count: brand.productCount })}
      </p>
    </Link>
  );
}

/** The grid used for brand cards. */
export const brandGridClass = "grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3";
