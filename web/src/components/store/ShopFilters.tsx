"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { PRODUCT_SORTS, type ProductFacets, type ProductSort, type PublicBrandCard, type PublicCategory } from "@latelylebanon/shared";
import { fmt, getMessages } from "@/i18n";
import { cn } from "@/lib/cn";
import { FILTER_PARAMS, SHOP_PARAMS } from "@/lib/shop-params";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Drawer } from "@/components/ui/Drawer";
import { Checkbox, Input, Select } from "@/components/ui/Field";
import { CloseIcon, MinusIcon, PlusIcon, SearchIcon } from "@/components/ui/icons";

const t = getMessages();


type Changes = Partial<Record<(typeof SHOP_PARAMS)[number], string | null>>;

interface ShopState {
  params: URLSearchParams;
  pending: boolean;
  update: (changes: Changes, options?: { replace?: boolean }) => void;
}

const ShopContext = createContext<ShopState | null>(null);

function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop must be used inside ShopBrowser");
  return ctx;
}

function findCategory(list: PublicCategory[], slug: string | null): PublicCategory | undefined {
  for (const c of list) {
    if (c.slug === slug) return c;
    const child = c.children.find((x) => x.slug === slug);
    if (child) return child;
  }
  return undefined;
}

const dollars = (cents: number, round: "floor" | "ceil") => String(Math[round](cents / 100));

/* ---------- Search ---------- */

function SearchBox() {
  const { params, update, pending } = useShop();
  const urlQ = params.get("q") ?? "";
  const [text, setText] = useState(urlQ);
  const typing = useRef(false);

  // Follow the URL when it changes from elsewhere, for example "Clear all".
  useEffect(() => {
    if (!typing.current) setText(urlQ);
  }, [urlQ]);

  // Search as you type, a moment after the last key press.
  useEffect(() => {
    if (!typing.current) return;
    const timer = setTimeout(() => {
      typing.current = false;
      if (text.trim() !== urlQ) update({ q: text.trim() || null }, { replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [text, urlQ, update]);

  function submit(e: FormEvent) {
    e.preventDefault();
    typing.current = false;
    update({ q: text.trim() || null });
  }

  return (
    <form role="search" onSubmit={submit} className="relative min-w-0 flex-1">
      <label htmlFor="shop-search" className="sr-only">
        {t.shop.searchLabel}
      </label>
      <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted rtl:right-3 rtl:left-auto" />
      <Input
        id="shop-search"
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        value={text}
        onChange={(e) => {
          typing.current = true;
          setText(e.target.value);
        }}
        placeholder={t.shop.searchPlaceholder}
        aria-busy={pending || undefined}
        className="ps-10 pe-11 [&::-webkit-search-cancel-button]:hidden"
      />
      {text && (
        <button
          type="button"
          onClick={() => {
            typing.current = false;
            setText("");
            update({ q: null });
          }}
          className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 items-center justify-center text-muted hover:text-ink rtl:right-auto rtl:left-1"
          aria-label={t.shop.clearSearch}
        >
          <CloseIcon className="size-4" />
        </button>
      )}
    </form>
  );
}

/* ---------- Filter panel ---------- */

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-t border-line py-6 first:border-t-0 first:pt-0">
      <legend className="label float-left mb-4 w-full text-muted">{title}</legend>
      <div className="clear-left">{children}</div>
    </fieldset>
  );
}

function Count({ value }: { value: number | undefined }) {
  if (value == null) return null;
  return <span className="ms-1 text-muted tabular-nums">({value})</span>;
}

function PriceFilter({ facets }: { facets: ProductFacets | null }) {
  const { params, update } = useShop();
  const urlMin = params.get("min") ?? "";
  const urlMax = params.get("max") ?? "";
  const [min, setMin] = useState(urlMin);
  const [max, setMax] = useState(urlMax);

  useEffect(() => {
    setMin(urlMin);
    setMax(urlMax);
  }, [urlMin, urlMax]);

  function apply(e: FormEvent) {
    e.preventDefault();
    let lo = min.trim();
    let hi = max.trim();
    // Swap them if the range was typed backwards.
    if (lo && hi && Number(lo) > Number(hi)) [lo, hi] = [hi, lo];
    update({ min: lo || null, max: hi || null });
  }

  const changed = min !== urlMin || max !== urlMax;
  return (
    <form onSubmit={apply} className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Input
          aria-label={t.shop.min}
          type="number"
          inputMode="numeric"
          min={0}
          value={min}
          onChange={(e) => setMin(e.target.value)}
          placeholder={facets?.price ? `$${dollars(facets.price.minCents, "floor")}` : `$ ${t.shop.min}`}
          className="tabular-nums"
        />
        <span aria-hidden className="text-muted">
          –
        </span>
        <Input
          aria-label={t.shop.max}
          type="number"
          inputMode="numeric"
          min={0}
          value={max}
          onChange={(e) => setMax(e.target.value)}
          placeholder={facets?.price ? `$${dollars(facets.price.maxCents, "ceil")}` : `$ ${t.shop.max}`}
          className="tabular-nums"
        />
      </div>
      <Button type="submit" variant="secondary" block disabled={!changed}>
        {t.shop.apply}
      </Button>
    </form>
  );
}

function FilterPanel({ categories, brands, facets }: { categories: PublicCategory[]; brands: PublicBrandCard[]; facets: ProductFacets | null }) {
  const { params, update } = useShop();
  const category = params.get("category");
  const selectedBrands = (params.get("brand") ?? "").split(",").filter(Boolean);

  function toggleBrand(slug: string) {
    const next = selectedBrands.includes(slug) ? selectedBrands.filter((s) => s !== slug) : [...selectedBrands, slug];
    update({ brand: next.join(",") || null });
  }

  // Live counts when available, otherwise the store-wide totals.
  const countOf = (c: PublicCategory) => (facets?.categories ? (facets.categories[c.slug] ?? 0) : c.productCount);
  // Empty categories only add noise, unless one is the current filter.
  const shown = (c: PublicCategory) => countOf(c) > 0 || c.slug === category;

  // Only the main categories show at first. A main category opens by itself when it, or one of
  // its sub categories, is the current filter.
  const [expanded, setExpanded] = useState<Set<number>>(() => {
    const open = categories.find((c) => c.slug === category || c.children.some((x) => x.slug === category));
    return new Set(open ? [open.id] : []);
  });
  const toggle = (id: number) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const categoryButton = (slug: string | null, label: string, count?: number, child = false) => {
    const active = category === slug;
    return (
      <button
        type="button"
        onClick={() => update({ category: slug })}
        aria-current={active ? "true" : undefined}
        className={cn(
          "flex min-w-0 flex-1 items-baseline justify-between gap-3 py-1.5 text-left text-body transition-colors hover:text-terracotta",
          child && "ps-4 text-ink-soft",
          active && "font-medium text-terracotta",
        )}
      >
        <span>{label}</span>
        {count != null && <span className="text-sm font-normal text-muted tabular-nums">{count}</span>}
      </button>
    );
  };

  return (
    <div>
      <FilterGroup title={t.shop.category}>
        <ul>
          <li className="flex items-center gap-2 pe-10">{categoryButton(null, t.nav.allProducts)}</li>
          {categories.filter(shown).map((c) => {
            const children = c.children.filter(shown);
            const open = expanded.has(c.id);
            const listId = `subcategories-${c.id}`;
            return (
              <li key={c.slug}>
                <div className={cn("flex items-center gap-2", children.length === 0 && "pe-10")}>
                  {categoryButton(c.slug, c.name, countOf(c))}
                  {children.length > 0 && (
                    <button
                      type="button"
                      onClick={() => toggle(c.id)}
                      aria-expanded={open}
                      aria-controls={listId}
                      aria-label={fmt(open ? t.shop.hideSubcategories : t.shop.showSubcategories, { category: c.name })}
                      className="flex size-8 shrink-0 items-center justify-center text-ink-soft transition-colors hover:text-terracotta"
                    >
                      {open ? <MinusIcon className="size-4" /> : <PlusIcon className="size-4" />}
                    </button>
                  )}
                </div>
                {children.length > 0 && open && (
                  <ul id={listId} className="pe-10">
                    {children.map((child) => (
                      <li key={child.slug} className="flex">
                        {categoryButton(child.slug, child.name, countOf(child), true)}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </FilterGroup>

      {brands.length > 0 && (
        <FilterGroup title={t.shop.brand}>
          <div className="flex flex-col gap-3">
            {brands.map((b) => {
              const count = facets?.brands ? (facets.brands[b.slug] ?? 0) : undefined;
              const checked = selectedBrands.includes(b.slug);
              return (
                <Checkbox
                  key={b.slug}
                  label={
                    <>
                      {b.name}
                      <Count value={count} />
                    </>
                  }
                  checked={checked}
                  disabled={!checked && count === 0}
                  onChange={() => toggleBrand(b.slug)}
                  className={cn(!checked && count === 0 && "cursor-not-allowed opacity-50")}
                />
              );
            })}
          </div>
        </FilterGroup>
      )}

      <FilterGroup title={t.shop.price}>
        <PriceFilter facets={facets} />
      </FilterGroup>

      <FilterGroup title={t.shop.availability}>
        <div className="flex flex-col gap-3">
          <Checkbox
            label={
              <>
                {t.shop.inStockOnly}
                <Count value={facets?.inStock} />
              </>
            }
            checked={params.get("inStock") === "1"}
            onChange={(e) => update({ inStock: e.target.checked ? "1" : null })}
          />
          {(facets == null || facets.onSale > 0 || params.get("onSale") === "1") && (
            <Checkbox
              label={
                <>
                  {t.shop.onSale}
                  <Count value={facets?.onSale} />
                </>
              }
              checked={params.get("onSale") === "1"}
              onChange={(e) => update({ onSale: e.target.checked ? "1" : null })}
            />
          )}
        </div>
      </FilterGroup>
    </div>
  );
}

/* ---------- Active filters ---------- */

function useActiveFilters(categories: PublicCategory[], brands: PublicBrandCard[]) {
  const { params } = useShop();
  const chips: { key: string; label: string; changes: Changes }[] = [];
  const q = params.get("q");
  if (q) chips.push({ key: "q", label: fmt(t.shop.searchFor, { q }), changes: { q: null } });
  const category = findCategory(categories, params.get("category"));
  if (category) chips.push({ key: "category", label: category.name, changes: { category: null } });
  const selected = (params.get("brand") ?? "").split(",").filter(Boolean);
  for (const slug of selected) {
    const name = brands.find((b) => b.slug === slug)?.name ?? slug;
    chips.push({ key: `brand-${slug}`, label: name, changes: { brand: selected.filter((s) => s !== slug).join(",") || null } });
  }
  const min = params.get("min");
  const max = params.get("max");
  if (min || max) {
    const label =
      min && max
        ? fmt(t.shop.priceRange, { min: `$${min}`, max: `$${max}` })
        : min
          ? fmt(t.shop.priceFrom, { min: `$${min}` })
          : fmt(t.shop.priceUpTo, { max: `$${max}` });
    chips.push({ key: "price", label, changes: { min: null, max: null } });
  }
  if (params.get("inStock") === "1") chips.push({ key: "inStock", label: t.shop.inStockOnly, changes: { inStock: null } });
  if (params.get("onSale") === "1") chips.push({ key: "onSale", label: t.shop.onSale, changes: { onSale: null } });
  return chips;
}

const clearAll: Changes = Object.fromEntries(FILTER_PARAMS.map((k) => [k, null]));

/* ---------- The whole browser ---------- */

/**
 * The shop's search, filters, sorting and active filter chips. Everything lives in the URL, so
 * results can be shared and survive a refresh. The results themselves are rendered on the server
 * and passed in as children; they fade while new results load.
 */
export function ShopBrowser({
  categories,
  brands,
  facets,
  total,
  children,
}: {
  categories: PublicCategory[];
  brands: PublicBrandCard[];
  facets: ProductFacets | null;
  total: number;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const params = new URLSearchParams(searchParams.toString());

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const update = useRef((changes: Changes, options?: { replace?: boolean }) => {
    const next = new URLSearchParams(paramsRef.current.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete("page");
    const qs = next.toString();
    const url = qs ? `${pathname}?${qs}` : pathname;
    startTransition(() => (options?.replace ? router.replace(url, { scroll: false }) : router.push(url, { scroll: false })));
  }).current;

  const state: ShopState = { params, pending, update };
  const sort = (params.get("sort") as ProductSort | null) ?? "newest";

  return (
    <ShopContext.Provider value={state}>
      <ShopBar categories={categories} brands={brands} total={total} sort={sort} onOpenFilters={() => setDrawerOpen(true)} />

      <div className="mt-8 grid gap-10 lg:grid-cols-[240px_1fr] lg:gap-12">
        <aside className="hidden lg:block" aria-label={t.shop.filters}>
          <div className="sticky top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <FilterPanel categories={categories} brands={brands} facets={facets} />
          </div>
        </aside>
        <div aria-busy={pending || undefined} className={cn("min-w-0 transition-opacity duration-200", pending && "opacity-50")}>
          {children}
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={t.shop.filters}
        side="left"
        closeLabel={t.nav.close}
        footer={
          <div className="flex flex-col gap-2">
            <Button size="lg" block onClick={() => setDrawerOpen(false)} loading={pending}>
              {total === 0 ? t.shop.showResultsNone : total === 1 ? t.shop.showResultsOne : fmt(t.shop.showResults, { count: total })}
            </Button>
            <Button variant="ghost" block onClick={() => update(clearAll)}>
              {t.shop.clearFilters}
            </Button>
          </div>
        }
      >
        <div className="p-5">
          <FilterPanel categories={categories} brands={brands} facets={facets} />
        </div>
      </Drawer>
    </ShopContext.Provider>
  );
}

function ShopBar({
  categories,
  brands,
  total,
  sort,
  onOpenFilters,
}: {
  categories: PublicCategory[];
  brands: PublicBrandCard[];
  total: number;
  sort: ProductSort;
  onOpenFilters: () => void;
}) {
  const { update, pending } = useShop();
  const chips = useActiveFilters(categories, brands);
  const filterCount = chips.filter((c) => c.key !== "q").length;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBox />
        <div className="flex gap-3">
          <Button variant="secondary" onClick={onOpenFilters} className="flex-1 lg:hidden">
            {filterCount ? fmt(t.shop.filtersCount, { count: filterCount }) : t.shop.filters}
          </Button>
          <label className="flex flex-1 items-center gap-3 sm:flex-none">
            <span className="hidden text-sm text-muted sm:inline">{t.shop.sort}</span>
            <span className="sr-only sm:hidden">{t.shop.sort}</span>
            <Select
              value={sort}
              onChange={(e) => update({ sort: e.target.value === "newest" ? null : e.target.value })}
              className="sm:w-52"
            >
              {PRODUCT_SORTS.map((s) => (
                <option key={s} value={s}>
                  {t.shop.sortOptions[s]}
                </option>
              ))}
            </Select>
          </label>
        </div>
      </div>

      <div className="flex min-h-8 flex-wrap items-center gap-2">
        <p className="me-2 text-sm text-muted tabular-nums" aria-live="polite">
          {pending ? t.shop.loading : total === 1 ? t.shop.resultsOne : fmt(t.shop.results, { count: total })}
        </p>
        {chips.map((c) => (
          <Chip key={c.key} onRemove={() => update(c.changes)} removeLabel={fmt(t.shop.removeFilter, { name: c.label })}>
            {c.label}
          </Chip>
        ))}
        {chips.length > 1 && (
          <button type="button" onClick={() => update(clearAll)} className="label link-underline ms-1 py-1">
            {t.shop.clearFilters}
          </button>
        )}
      </div>
    </div>
  );
}

/** Buttons for the empty results state, to clear the search or the filters. */
export function ShopEmptyActions({ hasQuery, hasFilters }: { hasQuery: boolean; hasFilters: boolean }) {
  const { update } = useShop();
  return (
    <>
      {hasQuery && (
        <Button variant="secondary" onClick={() => update({ q: null })}>
          {t.shop.clearSearch}
        </Button>
      )}
      {hasFilters && <Button onClick={() => update(clearAll)}>{t.shop.clearFilters}</Button>}
    </>
  );
}

