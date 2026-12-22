import { describe, expect, it } from "vitest";
import {
  FEATURED_LANDING_SLUG,
  LANDING_BUNDLES,
  bundleLines,
  defaultVariant,
  firstSentence,
  formatLandingPrice,
  isLowStock,
  linesSubtotal,
  mergeLine,
  orderLandingProducts,
  removeLine,
  resolveLines,
  selectLandingProducts,
  setLineQuantity,
  type LandingLine,
} from "./landing";
import type { CatalogueProduct, CatalogueVariant } from "./queries";

function variant(overrides: Partial<CatalogueVariant>): CatalogueVariant {
  return {
    id: "v1",
    size: null,
    color_name: null,
    color_hex: null,
    sku: null,
    price: 2290,
    compare_at_price: null,
    stock: 5,
    is_active: true,
    sort_order: 0,
    variant_images: [],
    ...overrides,
  };
}

function product(variants: CatalogueVariant[], slug = "some-product", id = "p1"): CatalogueProduct {
  return {
    id,
    slug,
    name: "منتج",
    name_fr: null,
    description: null,
    description_fr: null,
    kind: "single",
    status: "published",
    category_id: null,
    categories: null,
    published_at: null,
    product_variants: variants,
  };
}

describe("formatLandingPrice", () => {
  it("renders one unspaced number with the locale unit", () => {
    expect(formatLandingPrice(2290, "ar")).toBe("2290 دج");
    expect(formatLandingPrice(10600, "ar")).toBe("10600 دج");
    expect(formatLandingPrice(2290, "fr")).toBe("2290 DA");
    expect(formatLandingPrice(2290, "en")).toBe("2290 DA");
  });

  it("rounds to whole dinars", () => {
    expect(formatLandingPrice(2290.6, "ar")).toBe("2291 دج");
  });
});

describe("isLowStock", () => {
  it("is true only for one or two pieces left", () => {
    expect(isLowStock(0)).toBe(false);
    expect(isLowStock(1)).toBe(true);
    expect(isLowStock(2)).toBe(true);
    expect(isLowStock(3)).toBe(false);
  });
});

describe("firstSentence", () => {
  it("takes the first sentence of the description", () => {
    expect(firstSentence("كريم للعناية بالرقبة. يجمع بين PDRN والكولاجين.")).toBe(
      "كريم للعناية بالرقبة.",
    );
    expect(firstSentence("واقي شمس بملمس سيروم؟ نعم، خفيف.")).toBe("واقي شمس بملمس سيروم؟");
  });

  it("returns empty for a missing description and caps long text", () => {
    expect(firstSentence(null)).toBe("");
    expect(firstSentence("   ")).toBe("");
    const long = "أ".repeat(300);
    expect(firstSentence(long).length).toBeLessThanOrEqual(161);
  });
});

describe("orderLandingProducts", () => {
  it("puts the featured ad product first and keeps the rest in order", () => {
    const neck = product(
      [variant({ id: "a" })],
      "medicube-pdrn-collagen-gua-sha-neck-wrinkle-cream",
      "neck",
    );
    const bubble = product([variant({ id: "b" })], FEATURED_LANDING_SLUG, "bubble");
    const sun = product([variant({ id: "c" })], "medicube-zero-pore-moisture-sun-serum", "sun");
    expect(orderLandingProducts([neck, bubble, sun]).map((p) => p.id)).toEqual([
      "bubble",
      "neck",
      "sun",
    ]);
  });

  it("leaves the order untouched when the featured product is absent", () => {
    const neck = product([variant({ id: "a" })], "some-cream", "neck");
    const sun = product([variant({ id: "c" })], "some-serum", "sun");
    expect(orderLandingProducts([neck, sun])).toEqual([neck, sun]);
  });
});

describe("selectLandingProducts", () => {
  it("keeps only the three landing products, featured ad product first", () => {
    const enzo = product([variant({ id: "a" })], "enzo-keratin-massage-comb-en-4004", "enzo");
    const bubble = product([variant({ id: "b" })], FEATURED_LANDING_SLUG, "bubble");
    const sun = product([variant({ id: "c" })], "medicube-zero-pore-moisture-sun-serum", "sun");
    const dove = product([variant({ id: "d" })], "dove-whole-body-deo-sensitive", "dove");
    expect(selectLandingProducts([enzo, dove, sun, bubble]).map((p) => p.id)).toEqual([
      "bubble",
      "enzo",
      "sun",
    ]);
  });

  it("drops a landing product that is absent instead of substituting another", () => {
    const enzo = product([variant({ id: "a" })], "enzo-keratin-massage-comb-en-4004", "enzo");
    const dove = product([variant({ id: "d" })], "dove-whole-body-deo-sensitive", "dove");
    expect(selectLandingProducts([dove, enzo]).map((p) => p.id)).toEqual(["enzo"]);
  });
});

describe("defaultVariant", () => {
  it("picks the first variant with stock", () => {
    const soldOut = variant({ id: "a", stock: 0, sort_order: 0 });
    const stocked = variant({ id: "b", stock: 3, sort_order: 1 });
    expect(defaultVariant(product([soldOut, stocked]))?.id).toBe("b");
  });

  it("falls back to the first variant and to null without variants", () => {
    const only = variant({ id: "a", stock: 0 });
    expect(defaultVariant(product([only]))?.id).toBe("a");
    expect(defaultVariant(product([]))).toBeNull();
  });
});

describe("order lines", () => {
  const line = (variantId: string, quantity: number): LandingLine => ({
    productId: "p1",
    variantId,
    quantity,
  });

  it("mergeLine appends a new variant and merges an existing one, capped at stock", () => {
    expect(mergeLine([], line("a", 1), 5)).toEqual([line("a", 1)]);
    expect(mergeLine([line("a", 1)], line("a", 1), 5)).toEqual([line("a", 2)]);
    expect(mergeLine([line("a", 2)], line("a", 1), 2)).toEqual([line("a", 2)]);
    expect(mergeLine([line("a", 1)], line("b", 1), 5)).toEqual([line("a", 1), line("b", 1)]);
  });

  it("mergeLine adds nothing for a sold-out variant", () => {
    expect(mergeLine([], line("a", 1), 0)).toEqual([]);
  });

  it("setLineQuantity clamps to 1..stock and removeLine drops the line", () => {
    expect(setLineQuantity([line("a", 1)], "a", 9, 3)).toEqual([line("a", 3)]);
    expect(setLineQuantity([line("a", 2)], "a", 0, 3)).toEqual([line("a", 1)]);
    expect(removeLine([line("a", 1), line("b", 1)], "a")).toEqual([line("b", 1)]);
  });

  it("resolveLines joins prices, drops vanished or sold-out variants, clamps quantity", () => {
    const p = product([variant({ id: "a", price: 100, stock: 2 }), variant({ id: "b", stock: 0 })]);
    const resolved = resolveLines([line("a", 5), line("b", 1), line("gone", 1)], [p]);
    expect(resolved).toHaveLength(1);
    expect(resolved[0]?.quantity).toBe(2);
    expect(linesSubtotal(resolved)).toBe(200);
  });
});

describe("bundles", () => {
  const catalogue = (stock = 5): CatalogueProduct[] => [
    product(
      [variant({ id: "enzo-v", price: 5300, stock })],
      "enzo-keratin-massage-comb-en-4004",
      "enzo",
    ),
    product(
      [variant({ id: "ret-v", price: 2340, stock })],
      "medicube-deep-vita-a-retinol-serum",
      "ret",
    ),
    product(
      [variant({ id: "sun-v", price: 2100, stock })],
      "medicube-zero-pore-moisture-sun-serum",
      "sun",
    ),
    product(
      [variant({ id: "mask-v", price: 2290, stock })],
      "medicube-collagen-night-wrapping-mask",
      "mask",
    ),
    product(
      [variant({ id: "bubble-v", price: 2790, stock })],
      "medicube-pdrn-pink-collagen-bubble-serum",
      "bubble",
    ),
  ];
  const halfStocked = LANDING_BUNDLES.find((b) => b.id === "half-stocked")!;

  it("resolves to lines priced from the catalogue", () => {
    const lines = bundleLines(halfStocked, catalogue());
    expect(lines).not.toBeNull();
    expect(linesSubtotal(resolveLines(lines!, catalogue()))).toBe(15490);
  });

  it("returns null when a bundle product is missing", () => {
    const withoutBubble = catalogue().filter((p) => p.id !== "bubble");
    expect(bundleLines(halfStocked, withoutBubble)).toBeNull();
  });

  it("resolves the high-stock duo bundles to their tier totals", () => {
    const freeDuo = LANDING_BUNDLES.find((b) => b.id === "free-duo")!;
    const halfDuo = LANDING_BUNDLES.find((b) => b.id === "half-duo")!;
    // 2×5300 + 2×2790 + 2×2100 = 20380 (free tier); 5300 + 2×2790 + 2×2100 = 15080 (half tier).
    expect(linesSubtotal(resolveLines(bundleLines(freeDuo, catalogue())!, catalogue()))).toBe(
      20380,
    );
    expect(linesSubtotal(resolveLines(bundleLines(halfDuo, catalogue())!, catalogue()))).toBe(
      15080,
    );
  });

  it("keeps the duo bundles sellable without the two-piece care products", () => {
    const withoutCare = catalogue().filter((p) => p.id !== "ret" && p.id !== "mask");
    const freeDuo = LANDING_BUNDLES.find((b) => b.id === "free-duo")!;
    const halfDuo = LANDING_BUNDLES.find((b) => b.id === "half-duo")!;
    expect(bundleLines(freeDuo, withoutCare)).not.toBeNull();
    expect(bundleLines(halfDuo, withoutCare)).not.toBeNull();
  });

  it("returns null when stock cannot cover the required quantity", () => {
    const freeStocked = LANDING_BUNDLES.find((b) => b.id === "free-stocked")!;
    // The free-stocked bundle needs three ENZO combs; two in stock is not enough.
    expect(bundleLines(freeStocked, catalogue(2))).toBeNull();
    expect(bundleLines(freeStocked, catalogue(3))).not.toBeNull();
  });
});
