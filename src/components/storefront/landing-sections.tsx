import { Banknote, MessageCircle } from "lucide-react";
import { isDemoShop } from "@/components/storefront/demo-banner";
import { localized } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n-context";
import type { ResolvedLandingLine } from "@/lib/landing";
import { whatsappOrderText } from "@/lib/landing-whatsapp";
import { waLink } from "@/lib/whatsapp";

/**
 * Landing support sections: how ordering works, the questions buyers ask
 * before trusting cash on delivery, and the two always-reachable actions
 * (sticky order bar on phones, WhatsApp float).
 */

export function LandingSteps() {
  const { t } = useI18n();
  const steps = [t("landing.step1"), t("landing.step2"), t("landing.step3"), t("landing.step4")];

  return (
    <section className="border-y border-outline bg-surface">
      <div className="container-page py-12">
        <h2 className="mb-6 text-center font-display text-xl font-semibold sm:text-2xl">
          {t("landing.stepsTitle")}
        </h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li
              key={step}
              className="flex items-start gap-3 rounded-[14px] border border-outline bg-bg p-4"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 font-mono text-sm font-bold text-primary">
                {index + 1}
              </span>
              <span className="text-sm font-medium leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function LandingFaq() {
  const { t } = useI18n();
  const items = [
    { q: t("landing.faq1q"), a: t("landing.faq1a") },
    { q: t("landing.faq2q"), a: t("landing.faq2a") },
    { q: t("landing.faq3q"), a: t("landing.faq3a") },
    { q: t("landing.faq4q"), a: t("landing.faq4a") },
    { q: t("landing.faq5q"), a: t("landing.faq5a") },
    { q: t("landing.faq6q"), a: t("landing.faq6a") },
  ];

  return (
    <section className="container-page py-12">
      <h2 className="mb-6 text-center font-display text-xl font-semibold sm:text-2xl">
        {t("landing.faqTitle")}
      </h2>
      <div className="mx-auto flex max-w-2xl flex-col gap-3">
        {items.map((item) => (
          <details key={item.q} className="rounded-[14px] border border-outline bg-surface p-4">
            <summary className="cursor-pointer text-sm font-semibold">{item.q}</summary>
            <p className="mt-2 text-sm leading-relaxed text-on-surface-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/**
 * Phone-only order bar. It sits above the store's bottom tab bar (which is
 * fixed under 1024px), offset by the tab bar's height plus the safe area, so
 * the two fixed bars stack instead of covering each other.
 */
export function LandingStickyCta() {
  const { t } = useI18n();
  return (
    <div className="landing-sticky-cta sm:hidden">
      <a href="#landing-order" className="btn btn-lg landing-gold-btn btn-block">
        {t("landing.stickyCta")}
      </a>
    </div>
  );
}

/** Cash-on-delivery banner above the order form, plus the demo-shop note. */
export function LandingCodBanner() {
  const { t } = useI18n();
  return (
    <>
      <p className="flex items-center gap-2 rounded-[12px] border border-tertiary/40 bg-tertiary/10 px-4 py-3 text-sm font-semibold">
        <Banknote size={18} className="shrink-0 text-primary" aria-hidden="true" />
        {t("landing.orderCodBanner")}
      </p>
      {isDemoShop && (
        <p
          role="note"
          className="rounded-[10px] border border-tertiary/40 bg-tertiary/10 px-4 py-3 text-sm font-medium"
        >
          {t("demo.checkout")}
        </p>
      )}
    </>
  );
}

/**
 * Second order path for buyers who will not fill a form: one tap opens
 * WhatsApp with the exact basket and totals prefilled, so the conversation
 * starts from the numbers the buyer saw. The form stays the primary action;
 * this renders nothing when the shop has no usable WhatsApp number.
 */
export function LandingWhatsAppOrder({
  whatsapp,
  lines,
  subtotal,
  deliveryFee,
}: {
  whatsapp: string | null | undefined;
  lines: ResolvedLandingLine[];
  subtotal: number;
  deliveryFee: number | null;
}) {
  const { t, locale } = useI18n();
  if (lines.length === 0) return null;
  const text = whatsappOrderText(
    lines.map((l) => ({
      name: localized(locale, l.product.name, l.product.name_fr),
      quantity: l.quantity,
      lineTotal: l.variant.price * l.quantity,
    })),
    { subtotal, deliveryFee },
    {
      intro: t("landing.whatsappOrderIntro"),
      subtotal: t("cart.subtotal"),
      delivery: t("cart.delivery"),
      deliveryPending: t("landing.whatsappOrderDeliveryPending"),
      total: t("common.total"),
      cod: t("landing.whatsappOrderCod"),
    },
    locale,
  );
  const href = waLink(whatsapp, text);
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noreferrer" className="btn btn-secondary btn-lg btn-block">
      {t("landing.whatsappOrder")}
    </a>
  );
}

/** WhatsApp float; hidden entirely when the shop has no usable number. */
export function LandingWhatsAppFloat({ whatsapp }: { whatsapp: string | null | undefined }) {
  const { t } = useI18n();
  const link = waLink(whatsapp);
  if (!link) return null;

  return (
    <a
      href={link}
      target="_blank"
      rel="noreferrer"
      aria-label={t("landing.whatsappLabel")}
      className="landing-wa-float"
    >
      <MessageCircle size={24} aria-hidden="true" />
    </a>
  );
}
