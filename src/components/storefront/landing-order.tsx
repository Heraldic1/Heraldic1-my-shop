import { useState } from "react";
import { AddressFields } from "@/components/storefront/checkout-panels";
import { DeliveryChoice } from "@/components/storefront/delivery-choice";
import { QuickOrderPlaced } from "@/components/storefront/quick-order";
import { LandingLines } from "@/components/storefront/landing-selected";
import {
  EMPTY_CHECKOUT_FORM,
  submissionForm,
  toCustomer,
  type CheckoutForm,
} from "@/lib/checkout-form";
import { HALF_SHIPPING_FROM, pickupFee, resolveDelivery, useDeliveryZones } from "@/lib/delivery";
import { useI18n } from "@/lib/i18n-context";
import { LandingCodBanner, LandingWhatsAppOrder } from "@/components/storefront/landing-sections";
import {
  formatLandingPrice,
  linesSubtotal,
  trackLandingPurchase,
  type ResolvedLandingLine,
} from "@/lib/landing";
import { placeOrder } from "@/lib/order";
import { useStoreSettings, type CatalogueProduct, type CatalogueVariant } from "@/lib/queries";
import { isHomeOnlyWilaya } from "@/lib/wilayas";

/**
 * Landing order form.
 *
 * Mirrors QuickOrder's submit path exactly — same fields, same submissionForm
 * guard, same placeOrder RPC, same Purchase event — so a landing order is a
 * store order, with the same database checks and the same Sheets/bot export.
 * The one deliberate difference is rendering: totals use the landing page's
 * unspaced price format. Totals are display only; the database computes the
 * total it stores, and resolveDelivery keeps the two in agreement.
 */
export function LandingOrder({
  products,
  lines,
  onAddProduct,
  onLineVariant,
  onLineQuantity,
  onRemoveLine,
}: {
  products: CatalogueProduct[];
  lines: ResolvedLandingLine[];
  onAddProduct: (product: CatalogueProduct) => void;
  onLineVariant: (
    fromVariantId: string,
    product: CatalogueProduct,
    variant: CatalogueVariant,
  ) => void;
  onLineQuantity: (variantId: string, quantity: number) => void;
  onRemoveLine: (variantId: string) => void;
}) {
  const { t, locale } = useI18n();
  const { data: settings } = useStoreSettings();
  const { data: zones } = useDeliveryZones();
  const [form, setForm] = useState<CheckoutForm>(EMPTY_CHECKOUT_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<string | null>(null);

  if (placed) return <QuickOrderPlaced token={placed} phone={form.phone} />;
  if (settings && !settings.accepts_cod) return null;

  const subtotal = linesSubtotal(lines);
  const wilaya = form.wilaya || null;
  const delivery = resolveDelivery(
    settings ?? null,
    zones ?? [],
    wilaya,
    subtotal,
    form.delivery_method,
  );
  const homeFee = resolveDelivery(settings ?? null, zones ?? [], wilaya, subtotal).fee;
  // Home-only wilayas (El M'Ghair) never offer office pickup.
  const pickup = isHomeOnlyWilaya(wilaya) ? null : pickupFee(zones ?? [], wilaya);
  const feeText = (fee: number) => formatLandingPrice(fee, locale);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const effective = submissionForm(form);
    if (!effective) {
      setError(t("checkout.error.wilaya_unavailable"));
      return;
    }
    setSubmitting(true);
    setError(null);
    const result = await placeOrder(
      toCustomer(effective),
      lines.map((l) => ({ variant_id: l.variant.id, quantity: l.quantity })),
    );
    setSubmitting(false);
    if (result.error || !result.token) {
      setError(
        result.code
          ? t(`checkout.error.${result.code}`)
          : (result.error ?? t("common.somethingWrong")),
      );
      return;
    }
    trackLandingPurchase(subtotal + (wilaya ? delivery.fee : 0));
    setPlaced(result.token);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <LandingCodBanner />

      <LandingLines
        products={products}
        lines={lines}
        onAddProduct={onAddProduct}
        onLineVariant={onLineVariant}
        onLineQuantity={onLineQuantity}
        onRemoveLine={onRemoveLine}
      />

      <AddressFields form={form} onChange={setForm} />
      <DeliveryChoice
        wilaya={form.wilaya}
        homeFee={homeFee}
        pickupFee={pickupDisplayFee(pickup, delivery.source)}
        method={form.delivery_method}
        officeId={form.stopdesk_id}
        formatFee={(fee) =>
          delivery.source === "free" && fee === 0 ? t("landing.freeLabel") : feeText(fee)
        }
        onChange={({ method, officeId, officeName }) =>
          setForm({
            ...form,
            delivery_method: method,
            stopdesk_id: officeId,
            stopdesk_name: officeName,
          })
        }
      />
      <LandingTotals
        subtotal={subtotal}
        wilaya={wilaya}
        delivery={delivery}
        threshold={settings?.free_shipping_threshold ?? 0}
      />
      {error && (
        <p className="rounded-[10px] bg-error/10 px-3 py-2 text-sm text-error" role="alert">
          {error}
        </p>
      )}
      <LandingSubmitButton submitting={submitting} disabled={lines.length === 0} />
      <LandingWhatsAppOrder
        whatsapp={settings?.whatsapp}
        lines={lines}
        subtotal={subtotal}
        deliveryFee={wilaya ? delivery.fee : null}
      />
    </form>
  );
}

/** The form's one primary action: confirm the order, cash on delivery. */
function LandingSubmitButton({ submitting, disabled }: { submitting: boolean; disabled: boolean }) {
  const { t } = useI18n();
  return (
    <button
      type="submit"
      className="btn btn-lg landing-gold-btn btn-block"
      disabled={submitting || disabled}
    >
      {submitting ? t("checkout.placing") : t("landing.confirmOrder")}
    </button>
  );
}

/**
 * Pickup fee as displayed beside the home fee: free delivery covers pickup
 * too (both options show 0), and the half-price tier halves the pickup fee.
 */
function pickupDisplayFee(
  pickup: number | null,
  source: "zone" | "flat" | "half" | "free",
): number | null {
  if (pickup === null) return null;
  if (source === "free") return 0;
  if (source === "half") return Math.round(pickup / 2);
  return pickup;
}

/**
 * Order totals in the landing price format, with the free-delivery threshold
 * hint. Display only — resolveDelivery keeps these equal to the database fee.
 */
function LandingTotals({
  subtotal,
  wilaya,
  delivery,
  threshold,
}: {
  subtotal: number;
  wilaya: string | null;
  delivery: { fee: number; source: "zone" | "flat" | "half" | "free" };
  threshold: number;
}) {
  const { t, locale } = useI18n();
  const feeText = (fee: number) => formatLandingPrice(fee, locale);
  const row = (label: string, value: string, strong = false) => (
    <div
      className={strong ? "flex justify-between text-base font-semibold" : "flex justify-between"}
    >
      <dt className={strong ? undefined : "text-on-surface-muted"}>{label}</dt>
      <dd className="font-mono" dir="ltr">
        {value}
      </dd>
    </div>
  );

  return (
    <>
      <dl className="flex flex-col gap-2 rounded-[12px] bg-surface-mid p-4 text-sm">
        {row(t("cart.subtotal"), feeText(subtotal))}
        {row(
          t("cart.delivery"),
          !wilaya
            ? t("cart.deliveryCalculated")
            : delivery.source === "free"
              ? t("landing.freeLabel")
              : delivery.source === "half"
                ? `${feeText(delivery.fee)} (${t("landing.halfLabel")})`
                : feeText(delivery.fee),
        )}
        {row(t("common.total"), feeText(subtotal + (wilaya ? delivery.fee : 0)), true)}
      </dl>
      {threshold > 0 && subtotal >= HALF_SHIPPING_FROM && subtotal < threshold && (
        <p className="text-center text-sm font-semibold text-primary">
          {t("landing.freeShippingHint", { remaining: feeText(threshold - subtotal) })}
        </p>
      )}
      {threshold > 0 && subtotal < HALF_SHIPPING_FROM && (
        <p className="text-center text-sm font-semibold text-primary">
          {t("landing.halfShippingHint", {
            remaining: feeText(HALF_SHIPPING_FROM - subtotal),
          })}
        </p>
      )}
    </>
  );
}
