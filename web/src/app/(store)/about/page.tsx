import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { StoreSettings } from "@latelylebanon/shared";
import { getMessages } from "@/i18n";
import { apiGet } from "@/lib/api";
import { pagesEn } from "@/i18n/pages.en";
import { buttonClass } from "@/components/ui/Button";
import { Container, Section } from "@/components/store/sections";

const page = pagesEn.about;
const t = getMessages();

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: "/about" },
};

export default async function Page() {
  const settings = await apiGet<StoreSettings>("/settings", { tags: ["settings"] });
  // The About photo is set in Admin > Homepage and shop. Until then, use the home page photo.
  const photo = settings.aboutImage ?? settings.heroImage;

  return (
    <Container>
      <header className="grid gap-10 pt-10 pb-16 lg:grid-cols-12 lg:gap-12 lg:pt-14 lg:pb-24">
        <div className="flex flex-col justify-center gap-6 lg:col-span-6">
          <h1 className="font-serif text-title text-balance">{page.title}</h1>
          {page.intro && <p className="max-w-xl text-lead text-ink-soft">{page.intro}</p>}
          <div className="mt-2 flex flex-wrap gap-3">
            <Link href="/shop" className={buttonClass("primary", "lg")}>
              {t.nav.shop}
            </Link>
            <Link href="/brands" className={buttonClass("secondary", "lg")}>
              {t.nav.brands}
            </Link>
          </div>
        </div>
        <div className="relative aspect-4/5 overflow-hidden bg-sand-deep sm:aspect-3/2 lg:col-span-5 lg:col-start-8 lg:aspect-square">
          {photo && (
            <Image
              src={photo.lg}
              alt={photo.alt}
              fill
              priority
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
            />
          )}
        </div>
      </header>

      <Section>
        <ol className="grid gap-10 lg:grid-cols-3 lg:gap-12">
          {page.sections.map((s, i) => (
            <li key={i} className="flex flex-col gap-5 border-t border-line pt-6">
              <span aria-hidden className="font-serif text-heading text-terracotta tabular-nums">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="prose-ll text-body text-ink-soft [&>p:first-child]:font-serif [&>p:first-child]:text-card [&>p:first-child]:text-ink">
                {s.paragraphs.map((p, j) => (
                  <p key={j}>{p}</p>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </Section>
    </Container>
  );
}
