/**
 * The owner's brand colour, applied over the default theme.
 *
 * Text on the colour is black or white, whichever reads better by WCAG relative
 * luminance, so a pale yellow brand still gets legible buttons. Invalid input
 * is ignored rather than trusted: this string ends up inside a <style> tag.
 */
const HEX = /^#[0-9a-fA-F]{6}$/;

function channel(hex: string, start: number): number {
  const c = parseInt(hex.slice(start, start + 2), 16) / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
}

export function textOn(hex: string): "#111111" | "#ffffff" {
  const l = luminance(hex);
  // Contrast against black is (l + 0.05) / 0.05; against white 1.05 / (l + 0.05).
  return (l + 0.05) / 0.05 > 1.05 / (l + 0.05) ? "#111111" : "#ffffff";
}

/** The lightest dark-theme surface the brand colour is written on (--surface-high). */
const DARK_SURFACE = "#2b231b";

function readableOnDark(hex: string): boolean {
  return (luminance(hex) + 0.05) / (luminance(DARK_SURFACE) + 0.05) >= 4.5;
}

/**
 * A dark brand colour disappears on the dark theme. A near-grey one (black,
 * charcoal) flips to the theme's off-white; a hue is lightened until it reads.
 */
export function forDarkTheme(color: string): string {
  if (readableOnDark(color)) return color;
  const rgb = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  if (Math.max(...rgb) - Math.min(...rgb) < 30) return "#f2ece5";
  let next = color;
  for (let mix = 0.1; !readableOnDark(next); mix += 0.05) {
    next = `#${rgb
      .map((c) =>
        Math.round(c + (255 - c) * mix)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")}`;
  }
  return next;
}

function primaryRule(selector: string, color: string): string {
  return `${selector}{--primary:${color};--primary-solid:${color};--on-primary:${textOn(color)};}`;
}

export function brandCss(color: string | null | undefined): string | null {
  if (!color || !HEX.test(color)) return null;
  return (
    primaryRule(":root,:root[data-theme]", color) +
    primaryRule(':root[data-theme="dark"]', forDarkTheme(color))
  );
}
