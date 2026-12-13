import { MessageCircle } from "lucide-react";
import { useI18n } from "@/lib/i18n-context";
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
