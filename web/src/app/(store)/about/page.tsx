import type { Metadata } from "next";
import Image from "next/image";
import type { StoreSettings } from "@latelylebanon/shared";
import { apiGet } from "@/lib/api";
import { pagesEn } from "@/i18n/pages.en";
import { Container, PageHeader, Section } from "@/components/store/sections";

const page = pagesEn.about;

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
      <PageHeader title={page.title} intro={page.intro} />
      <Section className="grid gap-12 lg:grid-cols-12">
        <div className="flex max-w-2xl flex-col gap-8 lg:col-span-6">
          {page.sections.map((s, i) => (
            <div key={i} className="prose-ll text-lead text-ink-soft">
              {s.paragraphs.map((p, j) => (
                <p key={j}>{p}</p>
              ))}
            </div>
          ))}
        </div>
        <div className="relative aspect-4/5 overflow-hidden bg-sand-deep sm:aspect-3/2 lg:col-span-5 lg:col-start-8 lg:aspect-square lg:self-start">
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
      </Section>
    </Container>
  );
}
