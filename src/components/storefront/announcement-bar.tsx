import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n-context";
import { useStoreSettings } from "@/lib/queries";

/**
 * Shop-wide announcement line.
 *
 * Rendered above the header rather than inside it, so it is the first thing on the
 * page and does not push the header's own layout around. It shows only while the
 * owner has the announcement switched on in `store_settings` with some text saved:
 * an empty bar is worse than no bar, and a shop that has never opened the settings
 * page must look untouched.
 *
 * The two delivery-offer messages come from the locale dictionaries, so the bar
 * speaks the visitor's language: Arabic in Arabic, French in French. They take
 * turns instead of scrolling: each message fades in, stays a few seconds, then the
 * next one replaces it. A scrolling line cannot be paused on a phone (there is no
 * hover), and repeated copies crowd and overlap on narrow screens; one centred
 * message at a time stays readable everywhere. Both messages share one grid cell,
 * so the bar keeps the height of the taller one and never shifts the page.
 * Rotation pauses while the bar is hovered or focused, and visitors who ask for
 * reduced motion get the first message held still.
 *
 * Colours (dark brown background, cream text) are set on `.ann-bar` below.
 * To change how long each message stays, change ROTATE_MS.
 *
 * Not dismissible. A dismiss control is remembered per visitor, which means state,
 * and an announcement an owner wants seen is usually short-lived enough that the
 * extra machinery is not worth it yet.
 */
const ROTATE_MS = 4500;

const ROTATOR_CSS = `
.ann-bar { overflow: hidden; background: #3B2418; color: #F2E8DA; }
.ann-rotator { display: grid; }
.ann-msg {
  grid-area: 1 / 1;
  margin: 0;
  padding-inline: 1rem;
  text-align: center;
  opacity: 0;
  visibility: hidden;
  transition: opacity 0.6s ease, visibility 0.6s;
}
.ann-msg[data-active="true"] { opacity: 1; visibility: visible; }
@media (prefers-reduced-motion: reduce) {
  .ann-msg { transition: none; }
}
`;

function RotatingBar({ messages }: { messages: string[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || messages.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(
      () => setActive((i) => (i + 1) % messages.length),
      ROTATE_MS,
    );
    return () => window.clearInterval(id);
  }, [paused, messages.length]);

  return (
    <div
      className="ann-bar py-2 text-sm font-medium"
      role="status"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <style>{ROTATOR_CSS}</style>
      <div className="ann-rotator">
        {messages.map((message, i) => (
          <p
            key={message}
            className="ann-msg"
            data-active={i === active}
            aria-hidden={i !== active || undefined}
          >
            {message}
          </p>
        ))}
      </div>
    </div>
  );
}

export function AnnouncementBar() {
  const { data: settings } = useStoreSettings();
  const { t } = useI18n();
  const text = settings?.announcement?.trim();

  if (!settings?.announcement_enabled || !text) return null;
  return (
    <RotatingBar
      messages={[t("announcement.offer.half"), t("announcement.offer.free")]}
    />
  );
}

const COPIES = 4;

const MARQUEE_CSS = `
.ann-bar { overflow: hidden; background: #3B2418; color: #F2E8DA; }
.ann-track {
  display: flex;
  width: max-content;
  animation: ann-marquee 20s linear infinite;
  will-change: transform;
}
.ann-group {
  display: flex;
  flex: 0 0 auto;
  min-width: 100vw;
  align-items: center;
  justify-content: space-around;
  white-space: nowrap;
}
.ann-item { flex: 0 0 auto; padding-inline: 1rem; }
.ann-sep { flex: 0 0 auto; opacity: 0.6; }
.ann-bar:hover .ann-track,
.ann-bar:focus-within .ann-track { animation-play-state: paused; }
@keyframes ann-marquee {
  from { transform: translateX(-50%); }
  to { transform: translateX(0); }
}
@media (prefers-reduced-motion: reduce) {
  .ann-track { animation: none; width: 100%; }
  .ann-group { min-width: 0; width: 100%; justify-content: center; white-space: normal; }
  .ann-group[aria-hidden="true"],
  .ann-item[aria-hidden="true"],
  .ann-sep { display: none; }
}
`;

function Group({ text, hidden }: { text: string; hidden: boolean }) {
  return (
    <div className="ann-group" aria-hidden={hidden || undefined}>
      {Array.from({ length: COPIES }, (_, i) => (
        <span key={i} className="contents">
          {i > 0 && (
            <span className="ann-sep" aria-hidden="true">
              •
            </span>
          )}
          <p className="ann-item" dir="auto" aria-hidden={i > 0 || undefined}>
            {text}
          </p>
        </span>
      ))}
    </div>
  );
}

/**
 * The scrolling band itself, shared with the landing page, whose cash-on-
 * delivery line must scroll the same way without depending on the shop's
 * announcement being switched on.
 */
export function MarqueeBar({ text }: { text: string }) {
  return (
    <div className="ann-bar py-2 text-sm font-medium" role="status">
      <style>{MARQUEE_CSS}</style>
      {/* dir=ltr keeps the slide direction the same in Arabic and French; the text
          inside each copy still picks its own reading direction. */}
      <div className="ann-track" dir="ltr">
        <Group text={text} hidden={false} />
        <Group text={text} hidden />
      </div>
    </div>
  );
}
