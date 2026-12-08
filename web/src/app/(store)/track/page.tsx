import type { Metadata } from "next";
import { Suspense } from "react";
import { getMessages } from "@/i18n";
import { Container, PageHeader, Section } from "@/components/store/sections";
import { TrackForm } from "@/components/store/TrackForm";

const t = getMessages();

export const metadata: Metadata = {
  title: t.track.title,
  description: t.track.intro,
  alternates: { canonical: "/track" },
};

export default function TrackPage() {
  return (
    <Container>
      <PageHeader title={t.track.title} intro={t.track.intro} />
      <Section className="max-w-2xl">
        <Suspense>
          <TrackForm />
        </Suspense>
      </Section>
    </Container>
  );
}
