import Image from "next/image";
import Link from "next/link";
import type { ComponentType, SVGProps } from "react";
import type { StoreSettings } from "@latelylebanon/shared";
import { getMessages } from "@/i18n";
import { ArrowRightIcon, DeliveryIcon, ExchangeIcon, GiftIcon, WalletIcon, WhatsAppIcon } from "@/components/ui/icons";
import { Container } from "./sections";

const t = getMessages();

const button =
  "inline-flex h-12 items-center justify-center whitespace-nowrap rounded-md border px-5 text-[13px] font-medium uppercase tracking-[0.06em] transition-colors duration-150";

const perks: { key: keyof typeof t.home.perks; Icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { key: "delivery", Icon: DeliveryIcon },
  { key: "payment", Icon: WalletIcon },
  { key: "gift", Icon: GiftIcon },
  { key: "exchange", Icon: ExchangeIcon },
  { key: "support", Icon: WhatsAppIcon },
];

/** The top of the home page: the main photo card, up to two shop cards beside it, and the perks strip under them. */
export function HomeHero({ settings }: { settings: StoreSettings }) {
  // Older API versions don't send the cards yet.
  const tiles = settings.heroTiles ?? [];

  return (
    <Container className="pt-4 pb-16 sm:pt-6 lg:pb-20">
      <div className="grid gap-4 lg:grid-cols-3 lg:gap-5">
        <section
          className={`grid overflow-hidden rounded-2xl bg-paper lg:min-h-[460px] lg:grid-cols-[1.15fr_1fr] ${tiles.length ? "lg:col-span-2" : "lg:col-span-3"}`}
        >
          <div className="relative aspect-[4/3] overflow-hidden sm:aspect-[16/9] lg:order-2 lg:aspect-auto lg:[clip-path:polygon(24%_0,100%_0,100%_100%,0_100%)]">
            {settings.heroImage && (
              <Image
                src={settings.heroImage.lg}
                alt={settings.heroImage.alt}
                fill
                priority
                fetchPriority="high"
                sizes="(min-width: 1024px) 32vw, 100vw"
                className="animate-hero-zoom object-cover"
              />
            )}
          </div>
          <div className="flex animate-rise flex-col justify-center gap-5 p-6 sm:p-10 lg:order-1 lg:py-12 lg:pr-2 lg:pl-10 xl:pl-12">
            <p className="text-xs font-medium tracking-[0.12em] text-ink-soft uppercase">{t.home.kicker}</p>
            <h1 className="font-serif text-4xl leading-[1.05] text-balance sm:text-5xl lg:text-[2.75rem] xl:text-[3.25rem]">{settings.heroHeading}</h1>
            {settings.heroText && <p className="max-w-md text-[17px] leading-relaxed text-ink-soft">{settings.heroText}</p>}
            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
              <Link href="/shop" className={`${button} border-ink bg-ink text-paper hover:bg-ink-soft`}>
                {t.home.shopNow}
              </Link>
              <Link href="/brands" className={`${button} border-ink text-ink hover:bg-ink hover:text-paper`}>
                {t.home.meetBrands}
              </Link>
            </div>
          </div>
        </section>

        {tiles.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 lg:gap-5">
            {tiles.map((tile) => (
              <Link
                key={tile.heading}
                href={tile.href}
                className="group relative flex min-h-[200px] items-center overflow-hidden rounded-2xl bg-sand-deep p-6 sm:p-7"
              >
                <div className="relative z-10 flex max-w-[56%] flex-col gap-2">
                  <p className="font-serif text-2xl leading-[1.05] text-balance xl:text-[1.75rem]">{tile.heading}</p>
                  {tile.text && <p className="text-sm leading-snug text-ink-soft">{tile.text}</p>}
                  <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium">
                    {tile.linkLabel}
                    <ArrowRightIcon className="size-4 transition-transform duration-200 group-hover:translate-x-1 flip-rtl" />
                  </span>
                </div>
                {tile.image && (
                  <div className="absolute inset-y-5 right-5 w-[38%]">
                    <Image
                      src={tile.image.md}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 13vw, (min-width: 640px) 20vw, 40vw"
                      className="object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>

      <ul
        aria-label={t.home.perksLabel}
        className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 rounded-2xl border border-line bg-paper/60 p-5 sm:p-6 lg:mt-5 sm:grid-cols-3 xl:grid-cols-5 xl:gap-0 xl:p-0"
      >
        {perks.map(({ key, Icon }) => (
          <li
            key={key}
            className="flex items-start gap-3 last:col-span-2 sm:last:col-span-1 xl:my-7 xl:gap-4 xl:border-l xl:border-line xl:px-7 xl:first:border-l-0"
          >
            <Icon className="size-7 shrink-0 text-forest xl:size-9" />
            <div>
              <p className="text-[15px] leading-snug font-medium">{t.home.perks[key].title}</p>
              <p className="mt-1 text-sm leading-snug text-muted">{t.home.perks[key].text}</p>
            </div>
          </li>
        ))}
      </ul>
    </Container>
  );
}
