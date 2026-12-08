import type { Metadata } from "next";
import Image from "next/image";
import { excerpt, type PublicBrand, type PublicProductCard } from "@latelylebanon/shared";
import { fmt, getMessages } from "@/i18n";
import { apiGet } from "@/lib/api";
import { InstagramIcon } from "@/components/ui/icons";
import { RichText } from "@/components/ui/RichText";
import { Container, EmptyState, ProductGrid, Section, SectionHeading } from "@/components/store/sections";

const t = getMessages();

type Params = Promise<{ slug: string }>;
type BrandPage = PublicBrand & { products: PublicProductCard[] };

const getBrand = (slug: string) => apiGet<BrandPage>(`/brands/${encodeURIComponent(slug)}`);

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const b = await getBrand((await params).slug);
  return {
    title: b.name,
    description: excerpt(b.story),
    alternates: { canonical: `/brands/${b.slug}` },
    openGraph: { title: b.name, images: b.cover ? [{ url: b.cover.lg, width: b.cover.width, height: b.cover.height }] : [] },
  };
}

export default async function BrandPage({ params }: { params: Params }) {
  const brand = await getBrand((await params).slug);

  return (
    <Container>
      <header className="grid gap-8 pt-10 pb-14 lg:grid-cols-12 lg:gap-12 lg:pt-14 lg:pb-20">
        <div className="relative aspect-3/2 overflow-hidden bg-sand-deep lg:order-2 lg:col-span-7 lg:aspect-auto lg:min-h-[480px]">
          {brand.cover && (
            <Image
              src={brand.cover.lg}
              alt=""
              fill
              priority
              fetchPriority="high"
              sizes="(min-width: 1024px) 55vw, 100vw"
              className="object-cover"
            />
          )}
        </div>
        <div className="flex flex-col justify-center gap-6 lg:order-1 lg:col-span-5">
          <div className="flex items-center gap-4">
            {brand.logo && (
              <div className="relative size-16 shrink-0 border border-line bg-paper">
                <Image src={brand.logo.sm} alt={brand.logo.alt} fill sizes="64px" className="object-cover" />
              </div>
            )}
            <p className="label text-terracotta">{t.brands.kicker}</p>
          </div>
          <h1 className="font-serif text-title text-balance">{brand.name}</h1>
          <RichText value={brand.story} className="text-lead text-ink-soft" />
          {brand.instagramUrl && (
            <a
              href={brand.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="label link-underline inline-flex items-center gap-2 self-start py-1"
            >
              <InstagramIcon className="size-4" /> {t.brands.instagram}
            </a>
          )}
        </div>
      </header>

      <Section aria-labelledby="brand-products">
        <SectionHeading
          id="brand-products"
          title={fmt(t.brands.shopAll, { brand: brand.name })}
          href={brand.products.length > 0 ? `/shop?brand=${brand.slug}` : undefined}
          linkLabel={t.common.viewAll}
        />
        {brand.products.length === 0 ? <EmptyState title={brand.name} text={t.brands.empty} /> : <ProductGrid products={brand.products} priorityCount={4} />}
      </Section>
    </Container>
  );
}
