import { describe, expect, it } from "vitest";
import type { StoreSettings } from "./store-settings";
import { pickupFee, resolveDelivery, type DeliveryZone } from "./delivery";

// The same rule as delivery_fee_for() in schema.sql. If these drift apart, the
// buyer is shown one price and charged another.
const settings = { delivery_fee_flat: 600, free_shipping_threshold: 10000 } as StoreSettings;
const zones: DeliveryZone[] = [
  { wilaya: "Alger", fee: 650, stopdesk_fee: 400, eta_days: 2, is_active: true },
  { wilaya: "Oran", fee: 800, stopdesk_fee: null, eta_days: 3, is_active: true },
];

describe("resolveDelivery", () => {
  it("uses the zone fee, then the flat fee", () => {
    expect(resolveDelivery(settings, zones, "Alger", 2500).fee).toBe(650);
    expect(resolveDelivery(settings, zones, "Blida", 2500).fee).toBe(600);
  });

  it("charges the pickup price for pickup", () => {
    expect(resolveDelivery(settings, zones, "Alger", 2500, "stopdesk").fee).toBe(400);
  });

  it("is free above the threshold, whatever the method", () => {
    expect(resolveDelivery(settings, zones, "Alger", 10000, "stopdesk").fee).toBe(0);
    expect(resolveDelivery(settings, zones, "Oran", 12000).fee).toBe(0);
  });

  it("offers pickup only where it is priced", () => {
    expect(pickupFee(zones, "Alger")).toBe(400);
    expect(pickupFee(zones, "Oran")).toBeNull();
  });

  it("halves the fee from 15000 until the free threshold", () => {
    const tiered = { delivery_fee_flat: 600, free_shipping_threshold: 20000 } as StoreSettings;
    expect(resolveDelivery(tiered, zones, "Alger", 14999).fee).toBe(650);
    expect(resolveDelivery(tiered, zones, "Alger", 15000).fee).toBe(325);
    expect(resolveDelivery(tiered, zones, "Alger", 15000, "stopdesk").fee).toBe(200);
    expect(resolveDelivery(tiered, zones, "Blida", 19999).fee).toBe(300);
    expect(resolveDelivery(tiered, zones, "Alger", 20000).fee).toBe(0);
    expect(resolveDelivery(tiered, zones, "Alger", 15000).source).toBe("half");
  });
});
