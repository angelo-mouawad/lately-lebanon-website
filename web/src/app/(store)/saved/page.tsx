import type { Metadata } from "next";
import { getMessages } from "@/i18n";
import { Container, PageHeader } from "@/components/store/sections";
import { SavedList } from "@/components/store/SavedList";

const t = getMessages();

export const metadata: Metadata = { title: t.wishlist.title, robots: { index: false } };

export default function SavedPage() {
  return (
    <Container className="pb-20 lg:pb-24">
      <PageHeader title={t.wishlist.title} />
      <SavedList />
    </Container>
  );
}
