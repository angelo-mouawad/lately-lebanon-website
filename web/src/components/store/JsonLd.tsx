import { plainText, whatsappNumbers, type PublicProduct, type StoreSettings } from "@latelylebanon/shared";
import { SITE_URL } from "@/lib/config";

/** Structured data for search engines. `<` is escaped so content can't close the script tag. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function organizationLd(settings: StoreSettings) {
  return {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    name: settings.storeName,
    url: SITE_URL,
    logo: `${SITE_URL}/brand/lately-lebanon-logo-square.png`,
    email: settings.contactEmail,
    areaServed: { "@type": "Country", name: "Lebanon" },
    sameAs: settings.instagramUrl ? [settings.instagramUrl] : [],
    contactPoint: whatsappNumbers(settings).length
      ? whatsappNumbers(settings).map((telephone) => ({
          "@type": "ContactPoint",
          telephone,
          contactType: "customer service",
          availableLanguage: ["English", "Arabic", "French"],
        }))
      : [{ "@type": "ContactPoint", email: settings.contactEmail, contactType: "customer service", availableLanguage: ["English", "Arabic", "French"] }],
  };
}

const usd = (cents: number) => (cents / 100).toFixed(2);

/** "HandmadeBag" becomes "Handmade Bag", so hashtag-style tags read as words for search engines. */
const tagToWords = (tag: string) => tag.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/\s+/g, " ").trim();

/**
 * Delivery and returns, matching the returns page and Merchant Center: delivered across
 * Lebanon in 2 to 7 days (0 to 1 day to prepare, 2 to 6 in transit), returns within 7 days
 * by courier, with the customer paying the return delivery.
 */
function shippingDetails(feeCents: number) {
  const day = (min: number, max: number) => ({ "@type": "QuantitativeValue", minValue: min, maxValue: max, unitCode: "DAY" });
  return {
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: usd(feeCents), currency: "USD" },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "LB" },
    deliveryTime: { "@type": "ShippingDeliveryTime", handlingTime: day(0, 1), transitTime: day(2, 6) },
  };
}

const returnPolicy = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "LB",
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: 7,
  returnMethod: "https://schema.org/ReturnByMail",
  returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
  merchantReturnLink: `${SITE_URL}/returns`,
};

/** `shippingFeeCents` is the lowest delivery fee, shown to Google as the shipping cost. */
export function productLd(p: PublicProduct, { shippingFeeCents }: { shippingFeeCents: number }) {
  const url = `${SITE_URL}/products/${p.slug}`;
  const offerExtras = {
    priceCurrency: "USD",
    itemCondition: "https://schema.org/NewCondition",
    shippingDetails: shippingDetails(shippingFeeCents),
    hasMerchantReturnPolicy: returnPolicy,
  };
  const stockStatus = (inStock: boolean) => (inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock");
  // One offer per variant, so each size or colour has its own price and stock.
  const offers =
    p.variants.length > 1
      ? p.variants.map((v) => ({
          "@type": "Offer",
          name: v.label ? `${p.name} - ${v.label}` : p.name,
          url,
          price: usd(v.priceCents),
          availability: stockStatus(v.stock > 0),
          ...offerExtras,
        }))
      : { "@type": "Offer", url, price: usd(p.variants[0]?.priceCents ?? p.priceCents), availability: stockStatus(p.inStock), ...offerExtras };

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: p.name,
        description: p.seoDescription ?? plainText(p.description),
        image: p.images.map((i) => i.lg),
        url,
        category: p.category.name,
        ...(p.tags.length ? { keywords: [...new Set(p.tags.map(tagToWords))].join(", ") } : {}),
        brand: { "@type": "Brand", name: p.brand.name },
        ...(p.weightGrams != null ? { weight: { "@type": "QuantitativeValue", value: p.weightGrams, unitCode: "GRM" } } : {}),
        offers,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Shop", item: `${SITE_URL}/shop` },
          { "@type": "ListItem", position: 2, name: p.category.name, item: `${SITE_URL}/shop?category=${p.category.slug}` },
          { "@type": "ListItem", position: 3, name: p.name, item: url },
        ],
      },
    ],
  };
}
