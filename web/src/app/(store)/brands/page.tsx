import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { plainText, type PublicBrandCard } from "@latelylebanon/shared";
import { fmt, getMessages } from "@/i18n";
import { apiGet } from "@/lib/api";
import { Container } from "@/components/store/sections";

const t = getMessages();

export const metadata: Metadata = {
  title: t.brands.title,
  description: t.brands.intro,
  alternates: { canonical: "/brands" },
};

export default async function BrandsPage() {
  const brands = await apiGet<PublicBrandCard[]>("/brands");

  return (
    <Container className="pt-10 pb-20 lg:pt-14">
      <header className="mb-10 grid gap-4 border-b border-ink pb-8 lg:grid-cols-12 lg:items-end">
        <h1 className="font-serif text-5xl leading-none sm:text-6xl lg:col-span-6">{t.brands.title}</h1>
        <p className="max-w-xl text-[17px] leading-relaxed text-ink-soft lg:col-span-5 lg:col-start-8">{t.brands.intro}</p>
      </header>
      <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {brands.map((b) => (
          <li key={b.id} className="min-w-0">
            <Link href={`/brands/${b.slug}`} className="group flex h-full flex-col gap-4">
              <div className="relative aspect-[3/2] overflow-hidden bg-sand-deep">
                {b.cover && (
                  <Image
                    src={b.cover.lg}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                )}
              </div>
              <div className="flex items-center gap-3">
                {b.logo && (
                  <div className="relative size-10 shrink-0 border border-line">
                    <Image src={b.logo.sm} alt="" fill sizes="40px" className="object-cover" />
                  </div>
                )}
                <h2 className="min-w-0 font-serif text-2xl leading-tight break-words">
                  <span className="link-underline">{b.name}</span>
                </h2>
              </div>
              <p className="line-clamp-3 text-[15px] leading-relaxed text-ink-soft">{plainText(b.story)}</p>
              <p className="label mt-auto border-t border-line pt-3 text-muted">
                {b.productCount === 1 ? t.brands.productsOne : fmt(t.brands.products, { count: b.productCount })}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  );
}
