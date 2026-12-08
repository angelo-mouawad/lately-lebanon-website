import type { Metadata } from "next";
import type { PublicBrandCard } from "@latelylebanon/shared";
import { getMessages } from "@/i18n";
import { apiGet } from "@/lib/api";
import { BrandCard, brandGridClass, Container, EmptyState, PageHeader, Section } from "@/components/store/sections";

const t = getMessages();

export const metadata: Metadata = {
  title: t.brands.title,
  description: t.brands.intro,
  alternates: { canonical: "/brands" },
};

export default async function BrandsPage() {
  const brands = await apiGet<PublicBrandCard[]>("/brands");

  return (
    <Container>
      <PageHeader title={t.brands.title} intro={t.brands.intro} />
      <Section>
        {brands.length === 0 ? (
          <EmptyState title={t.brands.title} text={t.brands.empty} />
        ) : (
          <ul className={brandGridClass}>
            {brands.map((b) => (
              <li key={b.id} className="min-w-0">
                <BrandCard brand={b} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw" />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </Container>
  );
}
