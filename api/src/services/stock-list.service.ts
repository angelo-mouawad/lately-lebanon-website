import type { z } from "zod";
import type { AdminStockProduct, StockUpdateResult, stockUpdateSchema } from "@latelylebanon/shared";
import { notFound } from "../lib/errors";
import { prisma } from "../lib/prisma";
import { maybeImageSet } from "../storage/images";
import { refreshWebsite } from "./revalidate";

async function assertBrand(id: number) {
  if (!(await prisma.brand.findUnique({ where: { id }, select: { id: true } }))) throw notFound("That brand");
}

/** Every product of a brand with the stock of each size or colour. Archived ones are left out. */
export async function listBrandStock(brandId: number): Promise<AdminStockProduct[]> {
  await assertBrand(brandId);
  const rows = await prisma.product.findMany({
    where: { brandId, status: { not: "ARCHIVED" } },
    include: {
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      variants: { orderBy: [{ sortOrder: "asc" }, { id: "asc" }], select: { id: true, label: true, sku: true, stock: true } },
    },
    orderBy: { name: "asc" },
  });
  return rows.map((p) => ({
    id: p.id,
    name: p.name,
    status: p.status,
    image: maybeImageSet(p.images[0]?.key, p.name),
    variants: p.variants,
  }));
}

/**
 * Saves new stock numbers. Each one is only written if the stock is still what the page showed:
 * an order placed in the meantime would otherwise be overwritten. Those sizes are skipped and
 * reported with their current stock, and everything else is saved.
 */
export async function updateBrandStock(brandId: number, { variants }: z.output<typeof stockUpdateSchema>): Promise<StockUpdateResult> {
  await assertBrand(brandId);
  const results = await prisma.$transaction(
    variants.map((v) =>
      prisma.productVariant.updateMany({
        where: { id: v.id, stock: v.expected, product: { brandId, status: { not: "ARCHIVED" } } },
        data: { stock: v.stock },
      }),
    ),
  );
  const skippedIds = variants.filter((_, i) => results[i]!.count === 0).map((v) => v.id);
  const skipped = skippedIds.length
    ? await prisma.productVariant.findMany({
        where: { id: { in: skippedIds } },
        select: { id: true, label: true, stock: true, product: { select: { name: true } } },
      })
    : [];
  if (skipped.length < variants.length) refreshWebsite("catalog");
  return {
    saved: variants.length - skippedIds.length,
    skipped: skippedIds.map((id) => {
      const row = skipped.find((s) => s.id === id);
      return { id, name: row ? (row.label ? `${row.product.name} - ${row.label}` : row.product.name) : "A size that was removed", stock: row?.stock ?? null };
    }),
    products: await listBrandStock(brandId),
  };
}
