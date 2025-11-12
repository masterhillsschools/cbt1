
/**
 * Converts a hex color string to an RGB object.
 * @param hex The hex color string (e.g., "#RRGGBB").
 * @returns An object with r, g, b properties, or null if invalid.
 */
export const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
};

/**
 * Applies a theme color to the root element by setting CSS variables.
 * @param hexColor The hex color string to apply, or null to reset to defaults.
 */
export const applyThemeColor = (hexColor: string | null) => {
  const root = document.documentElement;
  if (hexColor) {
    const rgb = hexToRgb(hexColor);
    if (rgb) {
      // Set the base color in RGB parts for use with opacity
      root.style.setProperty('--primary-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
      // Tailwind uses a numbered palette; we'll create a few basic shades.
      // This is a simplified approach. A more advanced one might generate a full palette.
      root.style.setProperty('--color-primary-500', hexColor);
      root.style.setProperty('--color-primary-600', shadeColor(hexColor, -10));
      root.style.setProperty('--color-primary-700', shadeColor(hexColor, -20));
      root.style.setProperty('--color-primary-200', shadeColor(hexColor, 60));
      root.style.setProperty('--color-primary-100', shadeColor(hexColor, 80));
      root.style.setProperty('--color-primary-50', shadeColor(hexColor, 90));
      return;
    }
  }

  // Reset to default if color is null or invalid
  root.style.removeProperty('--primary-rgb');
  root.style.removeProperty('--color-primary-500');
  root.style.removeProperty('--color-primary-600');
  root.style.removeProperty('--color-primary-700');
  root.style.removeProperty('--color-primary-200');
  root.style.removeProperty('--color-primary-100');
  root.style.removeProperty('--color-primary-50');
};

/**
 * Lightens or darkens a hex color by a percentage.
 * @param color The hex color.
 * @param percent A value from -100 (darkest) to 100 (lightest).
 * @returns The new hex color string.
 */
function shadeColor(color: string, percent: number): string {
  let R = parseInt(color.substring(1, 3), 16);
  let G = parseInt(color.substring(3, 5), 16);
  let B = parseInt(color.substring(5, 7), 16);

  R = parseInt(((R * (100 + percent)) / 100).toString());
  G = parseInt(((G * (100 + percent)) / 100).toString());
  B = parseInt(((B * (100 + percent)) / 100).toString());

  R = R < 255 ? R : 255;
  G = G < 255 ? G : 255;
  B = B < 255 ? B : 255;

  R = Math.round(R);
  G = Math.round(G);
  B = Math.round(B);

  const RR = R.toString(16).length === 1 ? '0' + R.toString(16) : R.toString(16);
  const GG = G.toString(16).length === 1 ? '0' + G.toString(16) : G.toString(16);
  const BB = B.toString(16).length === 1 ? '0' + B.toString(16) : B.toString(16);

  return '#' + RR + GG + BB;
}
