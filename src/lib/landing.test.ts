import { describe, expect, it } from "vitest";
import {
  LANDING_BUNDLES,
  bundleLines,
  defaultVariant,
  firstSentence,
  formatLandingPrice,
  isLowStock,
  linesSubtotal,
  mergeLine,
  removeLine,
  resolveLines,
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
  ];
  const cheapest = LANDING_BUNDLES.find((b) => b.id === "cheapest")!;

  it("resolves to lines priced from the catalogue", () => {
    const lines = bundleLines(cheapest, catalogue());
    expect(lines).not.toBeNull();
    expect(linesSubtotal(resolveLines(lines!, catalogue()))).toBe(12030);
  });

  it("returns null when a bundle product is missing", () => {
    const withoutMask = catalogue().filter((p) => p.id !== "mask");
    expect(bundleLines(cheapest, withoutMask)).toBeNull();
  });

  it("returns null when stock cannot cover the required quantity", () => {
    const stocked = LANDING_BUNDLES.find((b) => b.id === "stocked")!;
    // The stocked bundle needs two ENZO combs; one in stock is not enough.
    expect(bundleLines(stocked, catalogue(1))).toBeNull();
    expect(bundleLines(stocked, catalogue(2))).not.toBeNull();
  });
});
