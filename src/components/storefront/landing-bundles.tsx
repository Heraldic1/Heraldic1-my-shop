import { Truck } from "lucide-react";
import { useI18n } from "@/lib/i18n-context";
import { localized } from "@/lib/i18n";
import {
  LANDING_BUNDLES,
  bundleLines,
  formatLandingPrice,
  linesSubtotal,
  resolveLines,
  type LandingBundle,
  type LandingLine,
  type ResolvedLandingLine,
} from "@/lib/landing";
import { useStoreSettings, type CatalogueProduct } from "@/lib/queries";
import { HALF_SHIPPING_FROM } from "@/lib/delivery";

/**
 * Ready-made bundles that reach the free-delivery threshold.
 *
 * Bundles are slug recipes resolved against the live catalogue: prices and
 * totals are computed from current variant prices, and a bundle whose items
 * cannot all be supplied disappears instead of selling short. Ordering a
 * bundle replaces the order lines with the bundle's lines.
 */
export function LandingBundles({
  products,
  onOrder,
}: {
  products: CatalogueProduct[];
  onOrder: (lines: LandingLine[]) => void;
}) {
  const { t } = useI18n();
  const { data: settings } = useStoreSettings();
  const threshold = settings?.free_shipping_threshold ?? 0;

  const resolved = LANDING_BUNDLES.map((bundle) => {
    const lines = bundleLines(bundle, products);
    return lines ? { bundle, lines, items: resolveLines(lines, products) } : null;
  }).filter((entry) => entry !== null);

  if (resolved.length === 0) return null;

  return (
    <section id="landing-bundles" className="container-page scroll-mt-20 py-12">
      <div className="mb-6 text-center">
        <h2 className="font-display text-xl font-semibold sm:text-2xl">
          {t("landing.bundlesTitle")}
        </h2>
        <p className="mt-1 text-sm text-on-surface-muted">{t("landing.bundlesSub")}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {resolved.map(({ bundle, lines, items }) => (
          <BundleCard
            key={bundle.id}
            bundle={bundle}
            items={items}
            threshold={threshold}
            onOrder={() => onOrder(lines)}
          />
        ))}
      </div>
    </section>
  );
}

function BundleCard({
  bundle,
  items,
  threshold,
  onOrder,
}: {
  bundle: LandingBundle;
  items: ResolvedLandingLine[];
  threshold: number;
  onOrder: () => void;
}) {
  const { t, locale } = useI18n();
  const total = linesSubtotal(items);
  const freeDelivery = threshold > 0 && total >= threshold;
  const halfDelivery = !freeDelivery && total >= HALF_SHIPPING_FROM;

  return (
    <article className="flex flex-col rounded-[16px] border border-outline bg-surface p-5">
      <h3 className="font-display text-base font-semibold">{t(bundle.nameKey)}</h3>

      <ul className="mt-3 flex flex-col gap-2 text-sm">
        {items.map(({ product, variant, quantity }) => (
          <li key={variant.id} className="flex items-baseline justify-between gap-2">
            <span>
              {localized(locale, product.name, product.name_fr)}{" "}
              <span className="text-on-surface-muted" dir="ltr">
                ×{quantity}
              </span>
            </span>
            <span className="font-mono" dir="ltr">
              {formatLandingPrice(variant.price * quantity, locale)}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-baseline justify-between border-t border-outline pt-3">
        <span className="text-sm font-medium">{t("landing.bundleTotal")}</span>
        <span className="text-lg font-bold" dir="ltr">
          {formatLandingPrice(total, locale)}
        </span>
      </div>

      {freeDelivery && (
        <span className="landing-cod-badge mt-3 self-start">
          <Truck size={13} aria-hidden="true" />
          {t("landing.bundleFree")}
        </span>
      )}
      {halfDelivery && (
        <span className="landing-cod-badge mt-3 self-start">
          <Truck size={13} aria-hidden="true" />
          {t("landing.bundleHalf")}
        </span>
      )}

      <span className="mt-auto block pt-4">
        <button type="button" className="btn btn-lg landing-gold-btn btn-block" onClick={onOrder}>
          {t("landing.bundleOrder")}
        </button>
      </span>
    </article>
  );
}
