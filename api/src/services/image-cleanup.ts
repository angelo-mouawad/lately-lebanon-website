import { prisma } from "../lib/prisma";
import { deleteImage } from "../storage/images";
import { storedTiles } from "./hero-tiles";

/**
 * Removes image files that no product, brand, category or settings row uses any more.
 * Duplicated products share photos, so a file is only deleted when its last user is gone.
 */
export async function deleteUnusedImages(keys: (string | null | undefined)[]): Promise<void> {
  const unique = new Set(keys.filter((k): k is string => Boolean(k)));
  if (unique.size === 0) return;
  // The home page cards are saved as JSON, so their pictures are checked here rather than in the query.
  const settingsRow = await prisma.settings.findUnique({ where: { id: 1 }, select: { heroTiles: true } });
  const tileKeys = new Set(storedTiles(settingsRow?.heroTiles).map((t) => t.imageKey));
  for (const key of unique) {
    if (tileKeys.has(key)) continue;
    const [images, brands, categories, settings] = await Promise.all([
      prisma.productImage.count({ where: { key } }),
      prisma.brand.count({ where: { OR: [{ logoKey: key }, { coverKey: key }] } }),
      prisma.category.count({ where: { imageKey: key } }),
      prisma.settings.count({ where: { OR: [{ heroImageKey: key }, { aboutImageKey: key }] } }),
    ]);
    if (images + brands + categories + settings === 0) await deleteImage(key);
  }
}
