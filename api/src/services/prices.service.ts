import type { z } from "zod";
import type { AdminPriceProduct, priceUpdateSchema } from "@latelylebanon/shared";
import { badRequest, notFound } from "../lib/errors";
import { prisma } from "../lib/prisma";
import { maybeImageSet } from "../storage/images";
import { refreshWebsite } from "./revalidate";

async function assertBrand(id: number) {
  if (!(await prisma.brand.findUnique({ where: { id }, select: { id: true } }))) throw notFound("That brand");
}

/** Every product of a brand with its prices, for changing many at once. Archived ones are left out. */
export async function listBrandPrices(brandId: number): Promise<AdminPriceProduct[]> {
  await assertBrand(brandId);
  const rows = await prisma.product.findMany({
    where: { brandId, status: { not: "ARCHIVED" } },
    include: {
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      variants: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }], select: { id: true, label: true, priceCents: true } },
    },
    orderBy: { name: "asc" },
  });
  return rows.map((p) => ({
    id: p.id,
    name: p.name,
    status: p.status,
    image: maybeImageSet(p.images[0]?.key, p.name),
    priceCents: p.priceCents,
    compareAtCents: p.compareAtCents,
    variants: p.variants,
  }));
}

/** Saves new prices for a brand. Either every change is saved or none is. */
export async function updateBrandPrices(brandId: number, { products }: z.output<typeof priceUpdateSchema>): Promise<AdminPriceProduct[]> {
  await assertBrand(brandId);
  const existing = await prisma.product.findMany({
    where: { id: { in: products.map((p) => p.id) }, brandId, status: { not: "ARCHIVED" } },
    select: { id: true, variants: { select: { id: true } } },
  });
  const variantIds = new Map(existing.map((p) => [p.id, new Set(p.variants.map((v) => v.id))]));
  for (const p of products) {
    const own = variantIds.get(p.id);
    if (!own || p.variants.some((v) => !own.has(v.id))) {
      throw badRequest("Some of these products changed since you opened this page. Reload it and try again.");
    }
  }

  await prisma.$transaction(
    products.flatMap((p) => [
      prisma.product.update({ where: { id: p.id }, data: { priceCents: p.priceCents, compareAtCents: p.compareAtCents } }),
      ...p.variants.map((v) => prisma.productVariant.update({ where: { id: v.id }, data: { priceCents: v.priceCents } })),
    ]),
  );
  refreshWebsite("catalog");
  return listBrandPrices(brandId);
}
