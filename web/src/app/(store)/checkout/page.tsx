import type { Metadata } from "next";
import type { DeliveryZoneOption, PaymentMethodOption } from "@latelylebanon/shared";
import { getMessages } from "@/i18n";
import { apiGet } from "@/lib/api";
import { CheckoutForm } from "@/components/store/CheckoutForm";
import { Container, PageHeader } from "@/components/store/sections";

const t = getMessages();

export const metadata: Metadata = { title: t.checkout.title, robots: { index: false } };

export default async function CheckoutPage() {
  const [zones, methods] = await Promise.all([
    apiGet<DeliveryZoneOption[]>("/delivery-zones", { tags: ["settings"] }),
    apiGet<PaymentMethodOption[]>("/payment-methods", { tags: ["settings"] }),
  ]);

  return (
    <Container className="pb-20 lg:pb-24">
      <PageHeader title={t.checkout.title} />
      <CheckoutForm zones={zones} methods={methods} />
    </Container>
  );
}
