/** Every filter the shop keeps in the URL. Changing any filter goes back to page 1. */
export const SHOP_PARAMS = ["q", "category", "brand", "min", "max", "inStock", "onSale", "sort", "page"] as const;

/** The params that narrow the results, as opposed to sorting and paging. */
export const FILTER_PARAMS = ["q", "category", "brand", "min", "max", "inStock", "onSale"] as const;
