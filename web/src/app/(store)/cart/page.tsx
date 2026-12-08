import type { Metadata } from "next";
import { getMessages } from "@/i18n";
import { CartView } from "@/components/store/CartView";
import { Container, PageHeader } from "@/components/store/sections";

const t = getMessages();

export const metadata: Metadata = { title: t.cart.title, robots: { index: false } };

export default function CartPage() {
  return (
    <Container className="pb-20 lg:pb-24">
      <PageHeader title={t.cart.title} />
      <CartView />
    </Container>
  );
}
