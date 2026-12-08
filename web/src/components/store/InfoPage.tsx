import type { ReactNode } from "react";
import type { InfoPage as InfoPageContent } from "@/i18n/pages.en";
import { Container, PageHeader, Section } from "./sections";

/** Layout for text pages: the shared page header, a readable column and an optional side column. */
export function InfoPage({ page, aside, children }: { page: InfoPageContent; aside?: ReactNode; children?: ReactNode }) {
  return (
    <Container>
      <PageHeader title={page.title} intro={page.intro} />
      <Section className="grid gap-12 lg:grid-cols-12">
        <div className="flex max-w-2xl flex-col lg:col-span-7">
          {page.sections.map((s, i) => (
            <section key={i} className="border-t border-line py-8 first:border-t-0 first:pt-0">
              {s.heading && <h2 className="mb-3 font-serif text-card">{s.heading}</h2>}
              <div className="prose-ll text-body text-ink-soft">
                {s.paragraphs.map((p, j) => (
                  <p key={j}>{p}</p>
                ))}
              </div>
            </section>
          ))}
          {children}
        </div>
        {aside && <aside className="lg:sticky lg:top-28 lg:col-span-4 lg:col-start-9 lg:self-start">{aside}</aside>}
      </Section>
    </Container>
  );
}
