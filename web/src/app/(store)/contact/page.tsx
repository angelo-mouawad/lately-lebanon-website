import type { Metadata } from "next";
import { formatLebanesePhone, whatsappNumbers, type StoreSettings } from "@latelylebanon/shared";
import { getMessages } from "@/i18n";
import { pagesEn } from "@/i18n/pages.en";
import { apiGet } from "@/lib/api";
import { whatsappLink } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/icons";
import { buttonClass } from "@/components/ui/Button";
import { InfoPage } from "@/components/store/InfoPage";
import { Panel } from "@/components/store/sections";

const page = pagesEn.contact;
const t = getMessages();

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const settings = await apiGet<StoreSettings>("/settings", { tags: ["settings"] });
  const numbers = whatsappNumbers(settings);

  return (
    <InfoPage
      page={page}
      aside={
        <Panel className="flex flex-col gap-3">
          {numbers.map((n) => (
            <a
              key={n}
              href={whatsappLink(n, t.whatsapp.greeting)}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass("primary", "lg", "gap-3")}
            >
              <WhatsAppIcon className="size-5" />
              {numbers.length > 1 ? `${t.whatsapp.button}: ${formatLebanesePhone(n)}` : t.whatsapp.button}
            </a>
          ))}
          {numbers.length === 0 && (
            <a
              href={`mailto:${settings.contactEmail}`}
              className={buttonClass("primary", "lg", "gap-3")}
            >
              {t.contact.emailButton}
            </a>
          )}
          <dl className="mt-3 flex flex-col gap-4 border-t border-line pt-6 text-body">
            {numbers.length > 0 && (
              <div>
                <dt className="label text-muted">WhatsApp</dt>
                {numbers.map((n) => (
                  <dd key={n} className="tabular-nums">
                    {formatLebanesePhone(n)}
                  </dd>
                ))}
              </div>
            )}
            <div>
              <dt className="label text-muted">Email</dt>
              <dd>
                <a href={`mailto:${settings.contactEmail}`} className="link-underline">
                  {settings.contactEmail}
                </a>
              </dd>
            </div>
            {settings.instagramUrl && (
              <div>
                <dt className="label text-muted">Instagram</dt>
                <dd>
                  <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="link-underline">
                    {settings.instagramUrl.replace(/^https?:\/\/(www\.)?/, "")}
                  </a>
                </dd>
              </div>
            )}
          </dl>
        </Panel>
      }
    />
  );
}
