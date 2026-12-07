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
 * The text scrolls as a marquee. Two identical copies sit side by side and the track
 * slides by exactly one copy, so the loop has no visible jump. Each copy is at least
 * one viewport wide, so a short sentence still travels across the whole screen
 * instead of crawling in a corner. The second copy is hidden from assistive
 * technology, and visitors who ask for reduced motion get the plain centred line.
 *
 * To reverse the direction, swap the two translateX values in `ann-marquee`.
 * To change the speed, change the duration in `.ann-track` (higher is slower).
 *
 * Not dismissible. A dismiss control is remembered per visitor, which means state,
 * and an announcement an owner wants seen is usually short-lived enough that the
 * extra machinery is not worth it yet.
 */
const MARQUEE_CSS = `
.ann-bar { overflow: hidden; }
.ann-track {
  display: flex;
  width: max-content;
  animation: ann-marquee 20s linear infinite;
  will-change: transform;
}
.ann-item {
  flex: 0 0 auto;
  min-width: 100vw;
  padding-inline: 1rem;
  text-align: center;
  white-space: nowrap;
}
.ann-bar:hover .ann-track,
.ann-bar:focus-within .ann-track { animation-play-state: paused; }
@keyframes ann-marquee {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}
@media (prefers-reduced-motion: reduce) {
  .ann-track { animation: none; width: 100%; }
  .ann-item { min-width: 0; width: 100%; white-space: normal; }
  .ann-item[aria-hidden="true"] { display: none; }
}
`;

export function AnnouncementBar() {
  const { data: settings } = useStoreSettings();
  const text = settings?.announcement?.trim();

  if (!settings?.announcement_enabled || !text) return null;

  return (
    <div className="ann-bar bg-primary py-2 text-sm font-medium text-on-primary" role="status">
      <style>{MARQUEE_CSS}</style>
      {/* dir=ltr keeps the slide direction the same in Arabic and French; the text
          inside each copy still picks its own reading direction. */}
      <div className="ann-track" dir="ltr">
        <p className="ann-item" dir="auto">
          {text}
        </p>
        <p className="ann-item" dir="auto" aria-hidden="true">
          {text}
        </p>
      </div>
    </div>
  );
}
