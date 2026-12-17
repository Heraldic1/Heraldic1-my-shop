import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import ThemeSwitch from "@/components/pinui/ThemeSwitch";
import type { Theme } from "@/lib/theme";
import "./theme-rain.css";

/**
 * Runs the Pin UI rain over the whole page. The vendored component is a
 * self-contained scene, so it is mounted as a transparent full-screen layer,
 * pressed once, and removed after the new theme has covered the screen.
 */
export function ThemeRain({ theme, onDone }: { theme: Theme; onDone: (next: Theme) => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Deferred one frame so the component's engine exists before the press.
    const frame = requestAnimationFrame(() =>
      ref.current?.querySelector<HTMLButtonElement>(".pts__toggle")?.click(),
    );
    return () => cancelAnimationFrame(frame);
  }, []);

  return createPortal(
    <div ref={ref} className="theme-rain" dir="ltr" aria-hidden="true">
      <ThemeSwitch theme={theme} onThemeChange={onDone} defaultEffect="rain" sound={false} fill />
    </div>,
    document.body,
  );
}
