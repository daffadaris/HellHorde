// The color of your side: soldiers, archers, flags and the roofs of the town. Chosen in the settings, for the whole device like the sound.
// Everything is drawn in the blue it had first, and `worn` turns that blue into the color of the kingdom.

/** Hue in degrees, then how strong and how light it is beside the blue. None is red: that is the horde's. */
export const KINGDOMS = {
  blue: { name: 'Blue' },
  teal: { name: 'Teal', hue: 176, strong: 0.78, light: -0.14 },
  violet: { name: 'Violet', hue: 264, strong: 0.72, light: 0 },
  green: { name: 'Green', hue: 116, strong: 0.55, light: -0.15 },
  white: { name: 'White', hue: 40, strong: 0.2, light: 0.24 },
};
const KEY = 'hellhorde-kingdom';
/** The id of the one that is worn. */
export let kingdom = 'blue';
try { const kept = localStorage.getItem(KEY); if (Object.hasOwn(KINGDOMS, kept)) kingdom = kept; } catch { /* storage blocked: starts blue */ }

/** Dresses the kingdom in `id` and remembers it. What is painted already stays as it is. */
export function dress(id) {
  if (!Object.hasOwn(KINGDOMS, id)) return;
  kingdom = id;
  try { localStorage.setItem(KEY, id); } catch { /* until the page closes */ }
}

const BLUE_HUE = 215;
/** A blue of the town, '#rrggbb', in the color of the kingdom: dark blues stay darker than light ones. */
export function worn(blue, id = kingdom) {
  const { hue, strong, light } = KINGDOMS[id];
  if (hue === undefined) return blue;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(blue.slice(i, i + 2), 16) / 255);
  const [hi, lo] = [Math.max(r, g, b), Math.min(r, g, b)];
  const [was, d] = [(hi + lo) / 2, hi - lo];
  const turn = d === 0 ? BLUE_HUE : 60 * (hi === r ? (((g - b) / d) + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4);
  const h = hue + (turn - BLUE_HUE) * 0.3;
  const s = (d === 0 ? 0 : d / (1 - Math.abs(2 * was - 1))) * strong;
  const l = Math.min(0.94, Math.max(0.05, was * (1 + light)));
  const at = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
  return `#${at(0)}${at(8)}${at(4)}`;
}
