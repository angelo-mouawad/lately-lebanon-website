import { buildMerchantFeed, type FeedProduct, type StoreSettings } from "@latelylebanon/shared";
import { apiGet } from "@/lib/api";
import { SITE_URL } from "@/lib/config";

/**
 * Google Merchant Center product feed: https://latelylebanon.com/feeds/google-merchant.xml
 * Add this URL as a scheduled fetch in Merchant Center. It follows the same cache as the
 * shop, so admin edits show up within seconds.
 */
export async function GET() {
  const [products, settings] = await Promise.all([
    apiGet<FeedProduct[]>("/feed"),
    apiGet<StoreSettings>("/settings", { tags: ["settings"] }),
  ]);
  return new Response(buildMerchantFeed(products, { siteUrl: SITE_URL, storeName: settings.storeName }), {
    headers: { "content-type": "application/xml; charset=utf-8" },
  });
}
