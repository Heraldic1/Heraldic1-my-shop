import type { Locale } from "./i18n";
import { sortVariants, type CatalogueProduct, type CatalogueVariant } from "./queries";

/**
 * Landing-page helpers. The owner requires prices as one unspaced number
 * ("2290 دج"), so the landing renders its own totals instead of reusing
 * QuickOrder as-is; delivery fees and ordering stay on the shared rules.
 */

const UNIT: Record<Locale, string> = {
  ar: "دج",
  fr: "DA",
  en: "DA",
};

/** "2290 دج" — no thousands separator, Western digits, like formatDzd. */
export function formatLandingPrice(amount: number, locale: Locale = "ar"): string {
  return `${Math.round(amount)} ${UNIT[locale]}`;
}

/** Scarcity badge rule: some stock left, but nearly gone. */
export function isLowStock(stock: number): boolean {
  return stock > 0 && stock <= 2;
}

/**
 * The benefit line on a landing card: the first sentence of the product's own
 * description, trimmed. Nothing is rewritten, so the card can never promise
 * more than the product page does.
 */
export function firstSentence(text: string | null | undefined): string {
  if (!text) return "";
  const flat = text.replace(/\s+/g, " ").trim();
  const match = flat.match(/^[^.!؟\n]+[.!؟]?/);
  const sentence = (match ? match[0] : flat).trim();
  return sentence.length > 160 ? `${sentence.slice(0, 160).trimEnd()}…` : sentence;
}

/** The product the traffic ad shows: first on the page and in the form. */
export const FEATURED_LANDING_SLUG = "medicube-pdrn-pink-collagen-bubble-serum";

/** Featured product first, the rest in catalogue order; unchanged without it. */
export function orderLandingProducts(products: CatalogueProduct[]): CatalogueProduct[] {
  const featured = products.find((p) => p.slug === FEATURED_LANDING_SLUG);
  if (!featured) return products;
  return [featured, ...products.filter((p) => p !== featured)];
}

/** The variant a landing order starts from: first in stock, else the first. */
export function defaultVariant(product: CatalogueProduct): CatalogueVariant | null {
  const variants = sortVariants(product.product_variants);
  return variants.find((v) => v.stock > 0) ?? variants[0] ?? null;
}

/**
 * One line of a landing order. Ids only — prices always come from the loaded
 * catalogue, and the database reprices on submit regardless.
 */
export type LandingLine = {
  productId: string;
  variantId: string;
  quantity: number;
};

/** A line joined back to its catalogue product and variant for display. */
export type ResolvedLandingLine = {
  product: CatalogueProduct;
  variant: CatalogueVariant;
  quantity: number;
};

/**
 * Add a line, merging into an existing line for the same variant. Quantity
 * is capped at the variant's stock; a sold-out variant adds nothing.
 */
export function mergeLine(lines: LandingLine[], line: LandingLine, stock: number): LandingLine[] {
  if (stock <= 0) return lines;
  const existing = lines.find((l) => l.variantId === line.variantId);
  if (!existing) {
    return [...lines, { ...line, quantity: Math.min(Math.max(line.quantity, 1), stock) }];
  }
  return lines.map((l) =>
    l.variantId === line.variantId
      ? { ...l, quantity: Math.min(l.quantity + line.quantity, stock) }
      : l,
  );
}

/** Set one line's quantity, clamped to 1..stock. */
export function setLineQuantity(
  lines: LandingLine[],
  variantId: string,
  quantity: number,
  stock: number,
): LandingLine[] {
  return lines.map((l) =>
    l.variantId === variantId
      ? { ...l, quantity: Math.min(Math.max(quantity, 1), Math.max(stock, 1)) }
      : l,
  );
}

/** Drop one line by variant. */
export function removeLine(lines: LandingLine[], variantId: string): LandingLine[] {
  return lines.filter((l) => l.variantId !== variantId);
}

/**
 * Join lines to the catalogue for display and totals. Lines whose variant
 * vanished or sold out since selection are dropped, quantities re-clamped
 * to current stock — the form can never offer what the database would
 * refuse.
 */
export function resolveLines(
  lines: LandingLine[],
  products: CatalogueProduct[],
): ResolvedLandingLine[] {
  const resolved: ResolvedLandingLine[] = [];
  for (const line of lines) {
    const product = products.find((p) => p.id === line.productId);
    const variant = product?.product_variants.find((v) => v.id === line.variantId && v.is_active);
    if (!product || !variant || variant.stock <= 0) continue;
    resolved.push({
      product,
      variant,
      quantity: Math.min(Math.max(line.quantity, 1), variant.stock),
    });
  }
  return resolved;
}

/** Display subtotal of resolved lines, from live variant prices. */
export function linesSubtotal(resolved: ResolvedLandingLine[]): number {
  return resolved.reduce((sum, l) => sum + l.variant.price * l.quantity, 0);
}

/**
 * Ready-made bundles reaching the delivery tiers, by slug and quantity only;
 * prices, stock and totals resolve live, so totals never go stale.
 */
export type LandingBundle = {
  id:
    | "free-stocked"
    | "free-enzo"
    | "free-care"
    | "free-duo"
    | "half-stocked"
    | "free-care-light"
    | "half-duo";
  nameKey:
    | "landing.bundleStocked"
    | "landing.bundleEnzo"
    | "landing.bundleCare"
    | "landing.bundleFreeDuo"
    | "landing.bundleHalfStocked"
    | "landing.bundleCareLight"
    | "landing.bundleHalfDuo";
  items: { slug: string; quantity: number }[];
};

export const LANDING_BUNDLES: LandingBundle[] = [
  {
    // 23740 DZD at 2026-12-16 prices: free delivery, all high-stock items.
    id: "free-stocked",
    nameKey: "landing.bundleStocked",
    items: [
      { slug: "enzo-keratin-massage-comb-en-4004", quantity: 3 },
      { slug: "medicube-pdrn-pink-collagen-bubble-serum", quantity: 1 },
      { slug: "medicube-zero-pore-moisture-sun-serum", quantity: 1 },
    ],
  },
  {
    // 21200 DZD: four combs alone clear the free threshold.
    id: "free-enzo",
    nameKey: "landing.bundleEnzo",
    items: [{ slug: "enzo-keratin-massage-comb-en-4004", quantity: 4 }],
  },
  {
    // 26030 DZD at 2026-12-16 prices: free delivery with the full care mix.
    id: "free-care",
    nameKey: "landing.bundleCare",
    items: [
      { slug: "enzo-keratin-massage-comb-en-4004", quantity: 2 },
      { slug: "medicube-pdrn-pink-collagen-bubble-serum", quantity: 1 },
      { slug: "medicube-kojic-acid-turmeric-vita-capsule-cream", quantity: 1 },
      { slug: "medicube-deep-vita-a-retinol-serum", quantity: 1 },
      { slug: "medicube-zero-pore-moisture-sun-serum", quantity: 1 },
    ],
  },
  {
    // 18440 DZD at 2026-12-16 prices: half-price tier, all high-stock items.
    id: "half-stocked",
    nameKey: "landing.bundleHalfStocked",
    items: [
      { slug: "enzo-keratin-massage-comb-en-4004", quantity: 2 },
      { slug: "medicube-pdrn-pink-collagen-bubble-serum", quantity: 1 },
      { slug: "medicube-zero-pore-moisture-sun-serum", quantity: 1 },
    ],
  },
  {
    // 21680 DZD at 2026-12-16 prices: care mix with Gua Sha clears the free threshold.
    id: "free-care-light",
    nameKey: "landing.bundleCareLight",
    items: [
      { slug: "enzo-keratin-massage-comb-en-4004", quantity: 1 },
      { slug: "medicube-pdrn-pink-collagen-bubble-serum", quantity: 1 },
      { slug: "medicube-kojic-acid-turmeric-vita-capsule-cream", quantity: 1 },
      { slug: "medicube-pdrn-collagen-gua-sha-neck-wrinkle-cream", quantity: 1 },
      { slug: "medicube-zero-pore-moisture-sun-serum", quantity: 1 },
    ],
  },
  {
    // 26280 DZD at 2026-12-16 prices: free tier from high-stock items only.
    id: "free-duo",
    nameKey: "landing.bundleFreeDuo",
    items: [
      { slug: "enzo-keratin-massage-comb-en-4004", quantity: 2 },
      { slug: "medicube-pdrn-pink-collagen-bubble-serum", quantity: 2 },
      { slug: "medicube-zero-pore-moisture-sun-serum", quantity: 2 },
    ],
  },
  {
    // 20980 DZD at 2026-12-16 prices: clears the free threshold; high-stock items only.
    // Bundle names carry no delivery-tier promise: the badge is computed from the live total.
    id: "half-duo",
    nameKey: "landing.bundleHalfDuo",
    items: [
      { slug: "enzo-keratin-massage-comb-en-4004", quantity: 1 },
      { slug: "medicube-pdrn-pink-collagen-bubble-serum", quantity: 2 },
      { slug: "medicube-zero-pore-moisture-sun-serum", quantity: 2 },
    ],
  },
];

/**
 * Resolve a bundle to order lines, or null when it cannot be sold whole:
 * a missing product, or a default variant short of the required quantity,
 * hides the bundle instead of selling a partial one.
 */
export function bundleLines(
  bundle: LandingBundle,
  products: CatalogueProduct[],
): LandingLine[] | null {
  const lines: LandingLine[] = [];
  for (const item of bundle.items) {
    const product = products.find((p) => p.slug === item.slug);
    const variant = product ? defaultVariant(product) : null;
    if (!product || !variant || variant.stock < item.quantity) return null;
    lines.push({ productId: product.id, variantId: variant.id, quantity: item.quantity });
  }
  return lines;
}

type FbqWindow = Window & {
  fbq?: (event: string, name: string, params: Record<string, unknown>) => void;
};

/**
 * Meta Pixel Purchase after a successful landing order, mirroring the
 * product-page form. Typed instead of `as any` so the landing code adds no
 * new lint errors.
 */
export function trackLandingPurchase(value: number): void {
  if (typeof window === "undefined") return;
  (window as FbqWindow).fbq?.("track", "Purchase", { value, currency: "DZD" });
}
