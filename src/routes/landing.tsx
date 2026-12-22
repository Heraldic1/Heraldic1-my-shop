import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { StoreLayout } from "@/components/storefront/store-layout";
import { LandingHero } from "@/components/storefront/landing-hero";
import { LandingBundles } from "@/components/storefront/landing-bundles";
import { LandingProducts } from "@/components/storefront/landing-products";
import { LandingOrder } from "@/components/storefront/landing-order";
import {
  LandingFaq,
  LandingSteps,
  LandingStickyCta,
  LandingWhatsAppFloat,
} from "@/components/storefront/landing-sections";
import { ErrorState, NoProducts, ProductSkeleton } from "@/components/ui/feedback";
import { storeSettingsQuery } from "@/lib/queries";
import { EMPTY_FILTERS, cataloguePageQuery, useCataloguePage } from "@/lib/catalogue";
import { useI18n } from "@/lib/i18n-context";
import { translate } from "@/lib/i18n";
import {
  defaultVariant,
  mergeLine,
  selectLandingProducts,
  removeLine,
  resolveLines,
  setLineQuantity,
  type LandingLine,
} from "@/lib/landing";
import {
  productImage,
  totalStock,
  type CatalogueProduct,
  type CatalogueVariant,
} from "@/lib/queries";

/**
 * Multi-product cash-on-delivery landing page for ad traffic.
 *
 * Same store, same catalogue, same order pipeline as the product pages — the
* difference is presentation: the three landing products (see selectLandingProducts)
 * on one page, with cash on delivery stated at every step and a scrolling
 * marquee carrying the delivery offer instead of the shop-wide rotating bar.
 * Orders placed here are store orders.
 */
const LANDING_FILTERS = { ...EMPTY_FILTERS, inStockOnly: true };

export const Route = createFileRoute("/landing")({
  loader: async ({ context }) => {
    // Prefetch so SSR emits the products instead of an empty shell; failures
    // are swallowed and the page shows its error state, like the home page.
    const settings = await context.queryClient
      .ensureQueryData(storeSettingsQuery())
      .catch(() => null);
    const first = await context.queryClient
      .ensureQueryData(cataloguePageQuery(LANDING_FILTERS, 1))
      .catch(() => null);
    // The catalogue pages at twelve; a landing page must show every in-stock
    // product, so page two is prefetched whenever the total spills over.
    let second = null;
    if (first && first.total > first.products.length) {
      second = await context.queryClient
        .ensureQueryData(cataloguePageQuery(LANDING_FILTERS, 2))
        .catch(() => null);
    }
    // The featured (ad) product's photo is the first thing a visitor looks
    // for; returning it lets the head preload it with the HTML.
    const featured = selectLandingProducts(
      [...(first?.products ?? []), ...(second?.products ?? [])].filter(
        (product) => totalStock(product) > 0,
      ),
    )[0];
    return { settings, featuredImage: featured ? productImage(featured) : null };
  },
  head: ({ loaderData, match }) => {
    const locale = match.context.locale;
    const name = loaderData?.settings?.name?.trim();
    const title = `${translate(locale, "landing.metaTitle")}${name ? ` — ${name}` : ""}`;
    const description = translate(locale, "landing.metaDescription");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
      ],
      links: loaderData?.featuredImage
        ? [
            {
              rel: "preload",
              as: "image",
              href: loaderData.featuredImage,
              fetchPriority: "high" as const,
            },
          ]
        : [],
    };
  },
  component: LandingPage,
});

function LandingPage() {
  const { t } = useI18n();
  const { settings } = Route.useLoaderData();
  const first = useCataloguePage(LANDING_FILTERS, 1);
  const total = first.data?.total ?? 0;
  const second = useQuery({
    ...cataloguePageQuery(LANDING_FILTERS, 2),
    enabled: total > (first.data?.products.length ?? 0),
  });

  // Featured (ad) product first: the first card is what the visitor clicked,
  // and the order form below starts from it too.
  const products = selectLandingProducts(
    [...(first.data?.products ?? []), ...(second.data?.products ?? [])].filter(
      (product) => totalStock(product) > 0,
    ),
  );

  // Order lines, lifted here so product cards, bundle cards and the order
  // form all edit the same order. Null means "not touched yet": the form
  // then starts from the featured product, like a product page would.
  const [lines, setLines] = useState<LandingLine[] | null>(null);
  const seed: LandingLine[] = (() => {
    const first = products[0];
    const variant = first ? defaultVariant(first) : null;
    return first && variant ? [{ productId: first.id, variantId: variant.id, quantity: 1 }] : [];
  })();
  const orderLines = lines ?? seed;
  const resolvedLines = resolveLines(orderLines, products);

  const scrollToOrder = () =>
    document.getElementById("landing-order")?.scrollIntoView({ behavior: "smooth" });

  const addProduct = (product: CatalogueProduct) => {
    const variant = defaultVariant(product);
    if (!variant) return;
    setLines(
      mergeLine(
        orderLines,
        { productId: product.id, variantId: variant.id, quantity: 1 },
        variant.stock,
      ),
    );
    scrollToOrder();
  };

  const orderBundle = (bundle: LandingLine[]) => {
    setLines(bundle);
    scrollToOrder();
  };

  const changeLineVariant = (
    fromVariantId: string,
    product: CatalogueProduct,
    variant: CatalogueVariant,
  ) => {
    const current = orderLines.find((l) => l.variantId === fromVariantId);
    setLines(
      mergeLine(
        removeLine(orderLines, fromVariantId),
        { productId: product.id, variantId: variant.id, quantity: current?.quantity ?? 1 },
        variant.stock,
      ),
    );
  };

  const changeLineQuantity = (variantId: string, quantity: number) => {
    const line = resolvedLines.find((l) => l.variant.id === variantId);
    setLines(setLineQuantity(orderLines, variantId, quantity, line?.variant.stock ?? quantity));
  };

  return (
    <StoreLayout hideAnnouncement>
      <LandingHero settings={settings} />

      {first.isPending ? (
        <section className="container-page py-12">
          <div className="product-grid">
            {Array.from({ length: 6 }, (_, index) => (
              <ProductSkeleton key={index} />
            ))}
          </div>
        </section>
      ) : first.isError ? (
        <section className="container-page py-12">
          <div className="mx-auto max-w-xl">
            <ErrorState message={first.error.message} onRetry={() => void first.refetch()} />
          </div>
        </section>
      ) : products.length === 0 ? (
        <section className="container-page py-12">
          <NoProducts />
        </section>
      ) : (
        <>
          <LandingProducts products={products} onSelect={addProduct} />
          <LandingBundles products={products} onOrder={orderBundle} />
          <LandingSteps />
          <section id="landing-order" className="container-page scroll-mt-24 py-12">
            <h2 className="mb-6 text-center font-display text-xl font-semibold sm:text-2xl">
              {t("landing.orderTitle")}
            </h2>
            <div className="mx-auto max-w-xl">
              <LandingOrder
                products={products}
                lines={resolvedLines}
                onAddProduct={addProduct}
                onLineVariant={changeLineVariant}
                onLineQuantity={changeLineQuantity}
                onRemoveLine={(variantId) => setLines(removeLine(orderLines, variantId))}
              />
            </div>
          </section>
          <LandingFaq />
        </>
      )}

      <LandingStickyCta />
      <LandingWhatsAppFloat whatsapp={settings?.whatsapp} />
    </StoreLayout>
  );
}
