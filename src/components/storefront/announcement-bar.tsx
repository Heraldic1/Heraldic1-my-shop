import { useStoreSettings } from "@/lib/queries";

/**
 * Shop-wide announcement line.
 *
 * Rendered above the header rather than inside it, so it is the first thing on the
 * page and does not push the header's own layout around. It reads from
 * `store_settings`, and shows nothing at all unless the owner has both written
 * something and switched it on: an empty bar is worse than no bar, and a shop that
 * has never opened the settings page must look untouched.
 *
 * The text scrolls as a marquee, left to right (natural for Arabic). The track holds
 * two identical groups and slides by exactly one group, so the loop has no visible
 * jump. Each group repeats the announcement COPIES times, separated by a dot, and is
 * at least one viewport wide, so several copies are visible side by side on a
 * desktop screen. Only the very first copy is exposed to assistive technology, and
 * visitors who ask for reduced motion get one plain centred line.
 *
 * Colours (dark brown background, cream text) are set on `.ann-bar` in MARQUEE_CSS.
 * To reverse the direction, swap the two translateX values in `ann-marquee`.
 * To change the speed, change the duration in `.ann-track` (higher is slower).
 * To show more or fewer copies, change COPIES.
 *
 * Not dismissible. A dismiss control is remembered per visitor, which means state,
 * and an announcement an owner wants seen is usually short-lived enough that the
 * extra machinery is not worth it yet.
 */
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

export function AnnouncementBar() {
  const { data: settings } = useStoreSettings();
  const text = settings?.announcement?.trim();

  if (!settings?.announcement_enabled || !text) return null;
  return <MarqueeBar text={text} />;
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
