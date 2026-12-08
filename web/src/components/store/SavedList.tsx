"use client";

import { getMessages } from "@/i18n";
import { useWishlist } from "@/lib/shop-stores";
import { ButtonLink } from "@/components/ui/Button";
import { RecentlyViewed } from "./RecentlyViewed";
import { EmptyState, ProductGrid } from "./sections";

const t = getMessages();

export function SavedList() {
  const saved = useWishlist();

  return (
    <>
      {saved.length === 0 ? (
        <EmptyState title={t.wishlist.empty} text={t.wishlist.emptyHint}>
          <ButtonLink href="/shop" variant="secondary">
            {t.cart.continue}
          </ButtonLink>
        </EmptyState>
      ) : (
        <ProductGrid products={saved} />
      )}
      <RecentlyViewed />
    </>
  );
}
