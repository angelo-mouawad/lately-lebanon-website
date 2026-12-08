export interface StoredTile {
  heading: string;
  text: string;
  linkLabel: string;
  href: string;
  imageKey: string | null;
}

/** Reads the saved hero cards, skipping anything malformed. */
export function storedTiles(value: unknown): StoredTile[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((t) => {
    if (!t || typeof t !== "object") return [];
    const { heading, text, linkLabel, href, imageKey } = t as Record<string, unknown>;
    if (typeof heading !== "string" || typeof linkLabel !== "string" || typeof href !== "string") return [];
    return [{ heading, text: typeof text === "string" ? text : "", linkLabel, href, imageKey: typeof imageKey === "string" ? imageKey : null }];
  });
}
