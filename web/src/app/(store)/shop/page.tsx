import type { Metadata } from "next";
import { Suspense } from "react";
import type { Paginated, ProductFacets, PublicBrandCard, PublicCategory, PublicProductCard } from "@latelylebanon/shared";
import { fmt, getMessages } from "@/i18n";
import { apiGet } from "@/lib/api";
import { ShopPagination } from "@/components/store/Pagination";
import { Container, EmptyState, PageHeader, ProductGrid, ProductGridSkeleton } from "@/components/store/sections";
import { ShopBrowser, ShopEmptyActions } from "@/components/store/ShopFilters";
import { SHOP_PARAMS } from "@/lib/shop-params";

const t = getMessages();

type Search = Record<string, string | string[] | undefined>;

function pick(search: Search) {
  const out: Record<string, string | undefined> = {};
  for (const key of SHOP_PARAMS) {
    const v = search[key];
    out[key] = (Array.isArray(v) ? v[0] : v) || undefined;
  }
  return out;
}

function findCategory(list: PublicCategory[], slug?: string): { category: PublicCategory; parent?: PublicCategory } | undefined {
  for (const c of list) {
    if (c.slug === slug) return { category: c };
    const child = c.children.find((x) => x.slug === slug);
    if (child) return { category: child, parent: c };
  }
  return undefined;
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<Search> }): Promise<Metadata> {
  const params = pick(await searchParams);
  const categories = await apiGet<PublicCategory[]>("/categories");
  const found = findCategory(categories, params.category);
  return {
    title: found ? found.category.name : t.shop.title,
    description: t.shop.intro,
    alternates: { canonical: found ? `/shop?category=${found.category.slug}` : "/shop" },
    // Search results are for visitors, not for search engines.
    ...(params.q ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function ShopPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = pick(await searchParams);
  const query = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => Boolean(e[1])));
  const facetQuery = new URLSearchParams(query);
  facetQuery.delete("sort");
  facetQuery.delete("page");
  const filtered = [...query.keys()].some((k) => k !== "sort") || (params.sort && params.sort !== "newest");
  // The default listing is cached; filtered combinations go straight to the API so the cache on
  // disk doesn't grow with every possible filter.
  const cache = filtered ? { revalidate: false as const } : {};

  const [result, facets, categories, brands] = await Promise.all([
    apiGet<Paginated<PublicProductCard>>(`/products?${query}`, cache),
    // The counts are a nice extra: the shop still works if they can't be loaded.
    apiGet<ProductFacets>(`/products/facets?${facetQuery}`, cache).catch(() => null),
    apiGet<PublicCategory[]>("/categories"),
    apiGet<PublicBrandCard[]>("/brands"),
  ]);
  const found = findCategory(categories, params.category);
  const hasFilters = ["category", "brand", "min", "max", "inStock", "onSale"].some((k) => params[k]);

  return (
    <Container>
      <PageHeader kicker={found?.parent?.name} title={found?.category.name ?? t.shop.title} intro={t.shop.intro} />
      <Suspense fallback={<ProductGridSkeleton columns={3} count={6} />}>
        <ShopBrowser categories={categories} brands={brands} facets={facets} total={result.total}>
          {result.items.length === 0 ? (
            <EmptyState title={params.q ? fmt(t.shop.noResultsFor, { q: params.q }) : t.shop.empty} text={params.q ? t.shop.noResultsHint : t.shop.emptyHint}>
              <ShopEmptyActions hasQuery={Boolean(params.q)} hasFilters={hasFilters} />
            </EmptyState>
          ) : (
            <ProductGrid products={result.items} priorityCount={2} columns={3} />
          )}
          <ShopPagination page={result.page} pageCount={result.pageCount} basePath="/shop" params={params} />
        </ShopBrowser>
      </Suspense>
    </Container>
  );
}
