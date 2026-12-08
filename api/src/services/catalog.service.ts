import type { Prisma } from "@prisma/client";
import type {
  FeedProduct,
  HomeData,
  Paginated,
  ProductListQuery,
  PublicBrand,
  PublicCategory,
  PublicProduct,
  ProductFacets,
  PublicProductCard,
  SearchSuggestion,
} from "@latelylebanon/shared";
import { notFound } from "../lib/errors";
import { prisma } from "../lib/prisma";
import { imageSet, maybeImageSet } from "../storage/images";
import {
  asNumberArray,
  asOptions,
  asRecord,
  asStringArray,
  cardInclude,
  paginate,
  priceSummary,
  publicBrandSelect,
  toBrandCard,
  toProductCard,
} from "./serializers";
import { loadSettings } from "./settings.service";
import { variantPrice } from "./pricing";

/** Only published products from visible brands are ever shown on the storefront. */
const visible: Prisma.ProductWhereInput = { status: "PUBLISHED", brand: { isActive: true } };

const newestFirst: Prisma.ProductOrderByWithRelationInput[] = [{ publishedAt: "desc" }, { id: "desc" }];

async function cards(where: Prisma.ProductWhereInput, take: number, orderBy = newestFirst) {
  const rows = await prisma.product.findMany({ where: { ...visible, ...where }, include: cardInclude, orderBy, take });
  return rows.map(toProductCard);
}

async function categoryAndChildrenIds(slug: string): Promise<number[] | null> {
  const category = await prisma.category.findUnique({
    where: { slug },
    select: { id: true, children: { select: { id: true } } },
  });
  return category ? [category.id, ...category.children.map((c) => c.id)] : null;
}

/**
 * Ids of products with a tag containing the search text. Spaces are ignored on both sides,
 * so "handmade bag" also finds a hashtag-style tag like "HandmadeBag".
 */
async function productIdsWithTag(q: string): Promise<number[]> {
  const needle = `%${q.toLowerCase().replace(/\s+/g, "")}%`;
  const rows = await prisma.$queryRaw<{ id: number }[]>`
    SELECT id FROM Product WHERE REPLACE(LOWER(CAST(tags AS CHAR)), ' ', '') LIKE ${needle}`;
  return rows.map((r) => Number(r.id));
}

type FilterKey = "category" | "brand" | "price" | "inStock" | "onSale";

const inStockWhere: Prisma.ProductWhereInput = { variants: { some: { stock: { gt: 0 } } } };
// A product is on sale when it has a "was" price above its current price.
const onSaleWhere = (): Prisma.ProductWhereInput => ({ compareAtCents: { gt: prisma.product.fields.priceCents } });

/** Turns the shop filters into a query. Filters named in skip are left out, for counting facets. */
async function productWhere(query: ProductListQuery, skip: FilterKey[] = []): Promise<Prisma.ProductWhereInput> {
  const and: Prisma.ProductWhereInput[] = [visible];

  if (query.category && !skip.includes("category")) {
    const ids = await categoryAndChildrenIds(query.category);
    and.push({ categoryId: { in: ids ?? [] } });
  }
  if (query.brand && !skip.includes("brand")) {
    and.push({ brand: { slug: { in: query.brand.split(",").filter(Boolean) } } });
  }
  if (!skip.includes("price")) {
    if (query.min != null) and.push({ priceCents: { gte: Math.round(query.min * 100) } });
    if (query.max != null) and.push({ priceCents: { lte: Math.round(query.max * 100) } });
  }
  if (query.inStock && !skip.includes("inStock")) and.push(inStockWhere);
  if (query.onSale && !skip.includes("onSale")) and.push(onSaleWhere());
  if (query.q) {
    const tagged = await productIdsWithTag(query.q);
    and.push({
      OR: [
        { name: { contains: query.q } },
        { description: { contains: query.q } },
        { brand: { name: { contains: query.q } } },
        { category: { name: { contains: query.q } } },
        ...(tagged.length ? [{ id: { in: tagged } }] : []),
      ],
    });
  }
  return { AND: and };
}

/** Counts behind the shop filters, so each option shows how many products it would leave. */
export async function productFacets(query: ProductListQuery): Promise<ProductFacets> {
  const [categoryWhere, brandWhere, priceWhere, stockWhere, saleWhere] = await Promise.all([
    productWhere(query, ["category"]),
    productWhere(query, ["brand"]),
    productWhere(query, ["price"]),
    productWhere(query, ["inStock"]),
    productWhere(query, ["onSale"]),
  ]);
  const [byCategory, byBrand, price, inStock, onSale, allCategories] = await Promise.all([
    prisma.product.groupBy({ by: ["categoryId"], where: categoryWhere, _count: { _all: true } }),
    prisma.product.groupBy({ by: ["brandId"], where: brandWhere, _count: { _all: true } }),
    prisma.product.aggregate({ where: priceWhere, _min: { priceCents: true }, _max: { priceCents: true } }),
    prisma.product.count({ where: { AND: [stockWhere, inStockWhere] } }),
    prisma.product.count({ where: { AND: [saleWhere, onSaleWhere()] } }),
    prisma.category.findMany({ select: { id: true, slug: true, parentId: true } }),
  ]);
  // Count each product under its own category and under the parent, like the shop listing does.
  const categories: Record<string, number> = {};
  const byId = new Map(allCategories.map((c) => [c.id, c]));
  for (const row of byCategory) {
    const own = byId.get(row.categoryId);
    if (!own) continue;
    categories[own.slug] = (categories[own.slug] ?? 0) + row._count._all;
    const parent = own.parentId != null ? byId.get(own.parentId) : undefined;
    if (parent) categories[parent.slug] = (categories[parent.slug] ?? 0) + row._count._all;
  }
  const brandSlugs = await prisma.brand.findMany({ where: { id: { in: byBrand.map((b) => b.brandId) } }, select: { id: true, slug: true } });
  const slugById = new Map(brandSlugs.map((b) => [b.id, b.slug]));
  return {
    categories,
    brands: Object.fromEntries(byBrand.flatMap((b) => (slugById.has(b.brandId) ? [[slugById.get(b.brandId)!, b._count._all]] : []))),
    price: price._min.priceCents != null && price._max.priceCents != null ? { minCents: price._min.priceCents, maxCents: price._max.priceCents } : null,
    inStock,
    onSale,
  };
}

export async function listProducts(query: ProductListQuery): Promise<Paginated<PublicProductCard>> {
  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    query.sort === "price-asc"
      ? [{ priceCents: "asc" }, { id: "desc" }]
      : query.sort === "price-desc"
        ? [{ priceCents: "desc" }, { id: "desc" }]
        : query.sort === "name"
          ? [{ name: "asc" }]
          : newestFirst;

  const where = await productWhere(query);
  const [total, rows] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      include: cardInclude,
      orderBy,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
  ]);
  return paginate(rows.map(toProductCard), total, query.page, query.limit);
}

export async function getProduct(slug: string): Promise<PublicProduct> {
  const p = await prisma.product.findFirst({
    where: { ...visible, slug },
    include: {
      brand: { select: { name: true, slug: true, story: true, logoKey: true } },
      category: { select: { name: true, slug: true } },
      images: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }] },
    },
  });
  if (!p) throw notFound("That product");

  const sameCategory = await cards({ categoryId: p.categoryId, id: { not: p.id } }, 4);
  const related =
    sameCategory.length >= 4
      ? sameCategory
      : [
          ...sameCategory,
          ...(await cards(
            { brandId: p.brandId, id: { notIn: [p.id, ...sameCategory.map((c) => c.id)] } },
            4 - sameCategory.length,
          )),
        ];

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    ...priceSummary(p),
    compareAtCents: p.compareAtCents,
    inStock: p.variants.some((v) => v.stock > 0),
    description: p.description,
    weightGrams: p.weightGrams,
    tags: asStringArray(p.tags),
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    options: asOptions(p.options),
    variants: p.variants.map((v) => ({
      id: v.id,
      label: v.label,
      options: asRecord(v.options),
      priceCents: variantPrice(p.priceCents, v.priceCents),
      stock: v.stock,
    })),
    images: p.images.map((i) => imageSet(i.key, i.alt || p.name)),
    brand: {
      name: p.brand.name,
      slug: p.brand.slug,
      story: p.brand.story,
      logo: maybeImageSet(p.brand.logoKey, `${p.brand.name} logo`),
    },
    category: p.category,
    related,
    createdAt: (p.publishedAt ?? p.createdAt).toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export async function listBrands() {
  const rows = await prisma.brand.findMany({
    where: { isActive: true },
    select: publicBrandSelect,
    orderBy: { name: "asc" },
  });
  return rows.map(toBrandCard);
}

export async function getBrand(slug: string): Promise<PublicBrand & { products: PublicProductCard[] }> {
  const b = await prisma.brand.findFirst({ where: { slug, isActive: true }, select: publicBrandSelect });
  if (!b) throw notFound("That brand");
  return {
    ...toBrandCard(b),
    instagramUrl: b.instagramUrl,
    products: await cards({ brandId: b.id }, 200),
  };
}

export async function listCategories(): Promise<PublicCategory[]> {
  const rows = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: { where: visible } } } },
  });
  const toPublic = (c: (typeof rows)[number]): PublicCategory => {
    const children = rows.filter((child) => child.parentId === c.id).map(toPublic);
    return {
      id: c.id,
      name: c.name,
      slug: c.slug,
      image: maybeImageSet(c.imageKey, c.name),
      parentId: c.parentId,
      // Opening a category also lists its sub categories' products, so they count here too.
      productCount: children.reduce((sum, child) => sum + child.productCount, c._count.products),
      children,
    };
  };
  return rows.filter((c) => c.parentId == null).map(toPublic);
}

/** Keeps the admin's chosen order for featured items. */
function inOrder<T extends { id: number }>(ids: number[], items: T[]): T[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

export async function getHome(): Promise<HomeData> {
  const settings = await loadSettings();
  const brandIds = asNumberArray(settings.featuredBrandIds);
  const productIds = asNumberArray(settings.featuredProductIds);

  const [brandRows, featured, newArrivals, categories] = await Promise.all([
    prisma.brand.findMany({
      where: { isActive: true, ...(brandIds.length ? { id: { in: brandIds } } : {}) },
      select: publicBrandSelect,
      orderBy: { createdAt: "asc" },
      take: brandIds.length || 4,
    }),
    productIds.length ? cards({ id: { in: productIds } }, productIds.length) : cards({ featured: true }, 8),
    cards({}, 8),
    listCategories(),
  ]);

  const shown = new Set([...featured, ...newArrivals].map((p) => p.id));
  const galleryPool = await cards({ id: { notIn: [...shown] } }, 6, [{ updatedAt: "desc" }]);
  const gallery = galleryPool.length >= 6 ? galleryPool : [...galleryPool, ...newArrivals].slice(0, 6);

  return {
    featuredBrands: (brandIds.length ? inOrder(brandIds, brandRows) : brandRows).map(toBrandCard),
    featuredProducts: productIds.length ? inOrder(productIds, featured) : featured,
    newArrivals,
    // Most products first. Ties keep the admin's order.
    categories: [...categories].sort((x, y) => y.productCount - x.productCount),
    gallery,
  };
}

export async function searchSuggestions(q: string): Promise<SearchSuggestion> {
  const term = q.trim();
  if (term.length < 2) return { products: [], brands: [] };
  const [products, brands] = await Promise.all([
    cards(
      {
        OR: [
          { name: { contains: term } },
          { brand: { name: { contains: term } } },
          { category: { name: { contains: term } } },
        ],
      },
      6,
    ),
    prisma.brand.findMany({
      where: { isActive: true, name: { contains: term } },
      select: { name: true, slug: true },
      take: 4,
    }),
  ]);
  return { products, brands };
}

/** Slugs and dates for sitemap.xml. */
/** Everything the Google Merchant Center feed needs, for every product shown on the website. */
export async function feedProducts(): Promise<FeedProduct[]> {
  const rows = await prisma.product.findMany({
    where: visible,
    include: {
      brand: { select: { name: true } },
      category: { select: { name: true, parent: { select: { name: true } } } },
      images: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: { sortOrder: "asc" } },
    },
    orderBy: newestFirst,
  });
  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    brand: p.brand.name,
    categoryPath: [p.category.parent?.name, p.category.name].filter((n): n is string => Boolean(n)),
    tags: asStringArray(p.tags),
    images: p.images.map((i) => imageSet(i.key).lg),
    compareAtCents: p.compareAtCents,
    weightGrams: p.weightGrams,
    variants: p.variants.map((v) => ({ id: v.id, label: v.label, priceCents: variantPrice(p.priceCents, v.priceCents), stock: v.stock })),
  }));
}

export async function sitemapEntries() {
  const [products, brands, categories] = await Promise.all([
    prisma.product.findMany({ where: visible, select: { slug: true, updatedAt: true } }),
    prisma.brand.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
    prisma.category.findMany({ select: { slug: true, updatedAt: true } }),
  ]);
  const map = (rows: { slug: string; updatedAt: Date }[]) =>
    rows.map((r) => ({ slug: r.slug, updatedAt: r.updatedAt.toISOString() }));
  return { products: map(products), brands: map(brands), categories: map(categories) };
}

export async function listDeliveryZones() {
  return prisma.deliveryZone.findMany({
    where: { isActive: true },
    select: { id: true, name: true, feeCents: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
}
