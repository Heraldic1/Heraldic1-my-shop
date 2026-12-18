import type { Locale } from "./i18n";
import { formatLandingPrice } from "./landing";

/**
 * Prefilled WhatsApp order message for the landing page's second order path.
 *
 * Some buyers will not fill a form but will send one WhatsApp message; the
 * message carries the exact basket and totals they saw, so the conversation
 * starts from confirmed numbers instead of a fresh price negotiation. The
 * delivery line is included only when a wilaya is chosen — before that the
 * fee is genuinely unknown and the message says so instead of guessing.
 */
export function whatsappOrderText(
  lines: { name: string; quantity: number; lineTotal: number }[],
  totals: { subtotal: number; deliveryFee: number | null },
  labels: {
    intro: string;
    subtotal: string;
    delivery: string;
    deliveryPending: string;
    total: string;
    cod: string;
  },
  locale: Locale = "ar",
): string {
  const price = (amount: number) => formatLandingPrice(amount, locale);
  const items = lines.map((l) => `• ${l.name} ×${l.quantity} — ${price(l.lineTotal)}`);
  const deliveryLine =
    totals.deliveryFee === null
      ? labels.deliveryPending
      : `${labels.delivery}: ${price(totals.deliveryFee)}`;
  const grandTotal = totals.subtotal + (totals.deliveryFee ?? 0);
  return [
    labels.intro,
    ...items,
    `${labels.subtotal}: ${price(totals.subtotal)}`,
    deliveryLine,
    `${labels.total}: ${price(grandTotal)}`,
    labels.cod,
  ].join("\n");
}
