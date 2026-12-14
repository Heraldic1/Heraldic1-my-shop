import { Banknote, Eye, Headphones, Truck } from "lucide-react";
import { MarqueeBar } from "@/components/storefront/announcement-bar";
import { useI18n } from "@/lib/i18n-context";
import { formatLandingPrice } from "@/lib/landing";
import { HALF_SHIPPING_FROM } from "@/lib/delivery";
import type { StoreSettings } from "@/lib/queries";

/**
 * Landing hero.
 *
 * The traffic campaign lands here, so cash on delivery is the headline, not a
 * footnote: it scrolls in the marquee, leads the headline, names the primary
 * action, and opens the trust strip. A buyer arriving from an ad decides in
 * seconds whether paying is safe; every line above the fold answers that.
 */
export function LandingHero({ settings }: { settings: StoreSettings | null }) {
  const { t, locale } = useI18n();
  const threshold = settings?.free_shipping_threshold ?? 0;

  const trust = [
    { icon: Banknote, title: t("landing.trustCodTitle"), body: t("landing.trustCodBody") },
    { icon: Truck, title: t("landing.trustDeliveryTitle"), body: t("landing.trustDeliveryBody") },
    { icon: Eye, title: t("landing.trustInspectTitle"), body: t("landing.trustInspectBody") },
    {
      icon: Headphones,
      title: t("landing.trustSupportTitle"),
      body: t("landing.trustSupportBody"),
    },
  ] as const;

  return (
    <>
      <MarqueeBar text={t("landing.marquee")} />
      <section className="overflow-hidden border-b border-outline bg-gradient-to-b from-bg to-bg-dim">
        <div className="container-page py-10 text-center sm:py-14">
          <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-outline bg-surface px-3.5 py-1.5 text-xs font-semibold text-secondary">
            <span className="size-[7px] shrink-0 rounded-full bg-secondary" aria-hidden="true" />
            {settings?.name ?? "OpenStore DZ"}
          </span>

          <h1 className="mx-auto mb-4 max-w-2xl font-display text-[clamp(30px,5.2vw,54px)] font-semibold leading-[1.15]">
            {t("landing.headline")}
          </h1>

          <p className="mx-auto mb-7 max-w-[560px] text-base leading-[1.7] text-on-surface-muted">
            {t("landing.subline")}
          </p>

          <div className="flex flex-wrap justify-center gap-3">
            <a href="#landing-order" className="btn btn-lg landing-gold-btn">
              {t("landing.ctaOrder")}
            </a>
            <a href="#landing-products" className="btn btn-secondary btn-lg">
              {t("landing.ctaBrowse")}
            </a>
          </div>

          {threshold > 0 && (
            <p className="mt-5 text-sm font-semibold text-primary">
              {t("landing.freeShipping", { threshold: formatLandingPrice(threshold, locale) })}
            </p>
          )}
          {threshold > 0 && (
            <p className="mt-1 text-sm font-semibold text-primary">
              {t("landing.halfShipping", {
                from: formatLandingPrice(HALF_SHIPPING_FROM, locale),
                to: formatLandingPrice(threshold - 1, locale),
              })}
            </p>
          )}
        </div>
      </section>

      <section className="border-b border-outline bg-surface">
        <div className="container-page grid gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {trust.map((item) => (
            <div key={item.title} className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-[10px] border border-outline bg-primary/5 text-primary">
                <item.icon size={18} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{item.title}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-on-surface-muted">
                  {item.body}
                </span>
              </span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
