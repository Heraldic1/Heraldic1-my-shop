import { Link } from "@tanstack/react-router";
import { Banknote, ImageOff } from "lucide-react";
import { useI18n } from "@/lib/i18n-context";
import { localized } from "@/lib/i18n";
import { defaultVariant, firstSentence, formatLandingPrice, isLowStock } from "@/lib/landing";
import { productImage, totalStock, type CatalogueProduct } from "@/lib/queries";
import { saleOf } from "@/lib/sale";

/**
 * Landing product grid.
 *
 * Only products with stock reach this list (the route filters, and the filter
 * is repeated here so a stale page can never advertise a sold-out product).
 * The price shown is the default variant's — the variant the order form
 * starts from — so the card and the form can never disagree.
 */
export function LandingProducts({
  products,
  onSelect,
}: {
  products: CatalogueProduct[];
  onSelect: (product: CatalogueProduct) => void;
}) {
  const { t } = useI18n();
  const available = products.filter((product) => totalStock(product) > 0);

  return (
    <section id="landing-products" className="container-page scroll-mt-20 py-12">
      <div className="mb-6 text-center">
        <h2 className="font-display text-xl font-semibold sm:text-2xl">
          {t("landing.productsTitle")}
        </h2>
        <p className="mt-1 text-sm text-on-surface-muted">{t("landing.productsSub")}</p>
      </div>

      <div className="landing-grid">
        {available.map((product, index) => (
          <LandingCard key={product.id} product={product} onSelect={onSelect} first={index === 0} />
        ))}
      </div>
    </section>
  );
}

function LandingCard({
  product,
  onSelect,
  first,
}: {
  product: CatalogueProduct;
  onSelect: (product: CatalogueProduct) => void;
  first: boolean;
}) {
  const { t, locale } = useI18n();
  const image = productImage(product);
  const variant = defaultVariant(product);
  const sale = variant ? saleOf(variant) : null;
  const stock = totalStock(product);
  const name = localized(locale, product.name, product.name_fr);
  const benefit = firstSentence(
    localized(locale, product.description ?? "", product.description_fr),
  );

  return (
    <article className="flex flex-col overflow-hidden rounded-[16px] border border-outline bg-surface">
      {/* Photo and title go straight to the product page; the order button
          below stays outside the link so ordering never navigates away. */}
      <Link
        to="/product/$slug"
        params={{ slug: product.slug }}
        className="grid aspect-[4/3] place-items-center bg-surface-high"
        aria-label={name}
      >
        {image ? (
          <img
            src={image}
            alt={name}
            // The first card is the ad product the visitor clicked: load it
            // immediately instead of waiting for scroll, like the home hero.
            // object-contain keeps the photo at its original proportions.
            loading={first ? "eager" : "lazy"}
            fetchPriority={first ? "high" : "auto"}
            decoding="async"
            className="size-full object-contain"
          />
        ) : (
          <ImageOff size={44} aria-hidden="true" />
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-display text-lg font-semibold leading-snug">
          <Link to="/product/$slug" params={{ slug: product.slug }} className="hover:underline">
            {name}
          </Link>
        </h3>
        {benefit && <p className="text-xs leading-relaxed text-on-surface-muted">{benefit}</p>}

        {variant && (
          <span className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <span className="text-2xl font-bold" dir="ltr">
              {formatLandingPrice(variant.price, locale)}
            </span>
            {sale && (
              <>
                <span className="text-sm text-on-surface-muted line-through" dir="ltr">
                  {formatLandingPrice(sale.was, locale)}
                </span>
                <span className="text-xs font-semibold text-primary" dir="ltr">
                  −{sale.percent}%
                </span>
              </>
            )}
          </span>
        )}

        <span className="flex flex-wrap gap-1.5">
          <span className="landing-cod-badge">
            <Banknote size={13} aria-hidden="true" />
            {t("landing.codBadge")}
          </span>
          {isLowStock(stock) && (
            <span className="landing-stock-badge">{t("landing.lowStock", { count: stock })}</span>
          )}
        </span>

        <span className="mt-auto flex flex-col gap-1.5 pt-2">
          <button
            type="button"
            className="btn btn-lg landing-gold-btn btn-block"
            onClick={() => onSelect(product)}
          >
            {t("landing.orderNow")}
          </button>
          <Link
            to="/product/$slug"
            params={{ slug: product.slug }}
            className="inline-flex min-h-9 items-center justify-center text-sm text-primary hover:underline"
          >
            {t("store.viewDetails")}
          </Link>
        </span>
      </div>
    </article>
  );
}
