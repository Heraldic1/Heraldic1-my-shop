import { describe, expect, it } from "vitest";
import { whatsappOrderText } from "./landing-whatsapp";

describe("whatsappOrderText", () => {
  const labels = {
    intro: "السلام، حبيت نطلب:",
    subtotal: "المجموع الفرعي",
    delivery: "التوصيل",
    deliveryPending: "التوصيل: يتحسب حسب الولاية",
    total: "المجموع",
    cod: "الدفع عند الاستلام.",
  };

  it("carries the basket and exact totals when the fee is known", () => {
    const text = whatsappOrderText(
      [{ name: "سيروم", quantity: 2, lineTotal: 9580 }],
      { subtotal: 9580, deliveryFee: 550 },
      labels,
      "ar",
    );
    expect(text).toContain("• سيروم ×2 — 9580 دج");
    expect(text).toContain("التوصيل: 550 دج");
    expect(text).toContain("المجموع: 10130 دج");
  });

  it("says the fee is pending instead of guessing before a wilaya is chosen", () => {
    const text = whatsappOrderText(
      [{ name: "سيروم", quantity: 1, lineTotal: 4790 }],
      { subtotal: 4790, deliveryFee: null },
      labels,
      "ar",
    );
    expect(text).toContain("التوصيل: يتحسب حسب الولاية");
    expect(text).toContain("المجموع: 4790 دج");
  });
});
