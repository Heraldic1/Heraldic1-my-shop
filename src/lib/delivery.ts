import { queryOptions, useQuery } from "@tanstack/react-query";
import { getSupabase } from "./supabase/client";
import type { StoreSettings } from "./queries";

/**
 * Delivery pricing.
 *
 * A row in `delivery_zones` overrides the flat fee for that wilaya. The flat fee
 * stays as the fallback so a store is usable before any zone is configured, and
 * so a wilaya the owner forgot still gets a sane number instead of zero.
 *
 * The carrier's own rate becomes authoritative once Guepex is connected; this is
 * the estimate shown before the parcel exists.
 */
export type DeliveryZone = {
  wilaya: string;
  fee: number;
  /** Pickup at the carrier's office. Null: pickup not offered in this wilaya. */
  stopdesk_fee: number | null;
  eta_days: number;
  is_active: boolean;
};

export type DeliveryMethod = "home" | "stopdesk";

async function fetchZones(): Promise<DeliveryZone[]> {
  const { data, error } = await getSupabase()
    .from("delivery_zones")
    .select("wilaya, fee, stopdesk_fee, eta_days, is_active")
    .eq("is_active", true);
  if (error) throw new Error(error.message);
  return (data ?? []) as DeliveryZone[];
}

const deliveryZonesQuery = () =>
  queryOptions({ queryKey: ["delivery_zones"] as const, queryFn: fetchZones });

export function useDeliveryZones() {
  return useQuery(deliveryZonesQuery());
}

/**
 * Subtotal from which delivery is half price, until the free threshold.
 * Mirrored as the literal 15000 in delivery_fee_for() in schema.sql — the
 * two must move together or the buyer is shown one price and charged another.
 */
export const HALF_SHIPPING_FROM = 15000;

/**
 * Fee and ETA for a wilaya. Falls back to the store's flat fee when no zone row
 * exists, is half price from HALF_SHIPPING_FROM, and is free once the subtotal
 * reaches the store's threshold.
 *
 * Display only. The order's real fee is set by `delivery_fee_for()` in
 * `supabase/schema.sql`, and this must stay the same rule or the buyer is shown
 * one number and charged another.
 */
export function resolveDelivery(
  settings: StoreSettings | null,
  zones: DeliveryZone[],
  wilaya: string | null,
  subtotal: number,
  method: DeliveryMethod = "home",
): { fee: number; etaDays: number; source: "zone" | "flat" | "half" | "free" } {
  const zone = wilaya ? zones.find((z) => z.wilaya === wilaya) : undefined;
  const etaDays = zone?.eta_days ?? settings?.delivery_eta_days ?? 3;
  const threshold = settings?.free_shipping_threshold ?? 0;
  if (threshold > 0 && subtotal >= threshold) return { fee: 0, etaDays, source: "free" };
  const base =
    method === "stopdesk" && zone?.stopdesk_fee != null
      ? { fee: zone.stopdesk_fee, source: "zone" as const }
      : zone
        ? { fee: zone.fee, source: "zone" as const }
        : { fee: settings?.delivery_fee_flat ?? 0, source: "flat" as const };
  if (subtotal >= HALF_SHIPPING_FROM) {
    return { fee: Math.round(base.fee / 2), etaDays, source: "half" };
  }
  return { fee: base.fee, etaDays, source: base.source };
}

/** The pickup price for a wilaya, or null where the owner does not offer pickup. */
export function pickupFee(zones: DeliveryZone[], wilaya: string | null): number | null {
  return zones.find((z) => z.wilaya === wilaya)?.stopdesk_fee ?? null;
}

export async function upsertZone(zone: {
  wilaya: string;
  fee: number;
  stopdesk_fee: number | null;
  eta_days: number;
}): Promise<void> {
  const { error } = await getSupabase()
    .from("delivery_zones")
    .upsert({ ...zone, is_active: true }, { onConflict: "wilaya" });
  if (error) throw new Error(error.message);
}

export async function deleteZone(wilaya: string): Promise<void> {
  const { error } = await getSupabase().from("delivery_zones").delete().eq("wilaya", wilaya);
  if (error) throw new Error(error.message);
}
