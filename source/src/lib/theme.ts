/** Turns the six brand colours into every colour the site uses. Shared by the server and the admin's live preview. */
export const HEX = /^#[0-9a-fA-F]{6}$/;
export type Theme = { primary: string; secondary: string; accent: string; gold: string; ink: string; muted: string };
export const PRESETS: Record<string, { name: string; about: string } & Theme> = {
  rose: { name: "Rose & champagne", about: "Warm rose, cream and soft gold", primary: "#f6e0da", secondary: "#f9f3eb", accent: "#c4866a", gold: "#c8a15f", ink: "#211517", muted: "#a59690" },
  blush: { name: "First blush", about: "The original pale palette", primary: "#f7e8e8", secondary: "#f5f0e9", accent: "#c99a83", gold: "#cfae7c", ink: "#191919", muted: "#a59a94" },
  noir: { name: "Black & gold", about: "Ivory, black lacquer and gold", primary: "#efe5d3", secondary: "#f8f4ec", accent: "#b48a4a", gold: "#cfa85a", ink: "#121010", muted: "#9c9184" },
  camellia: { name: "Camellia", about: "Deep red petals on porcelain", primary: "#f8dfe1", secondary: "#fbf4f1", accent: "#c25b6b", gold: "#cda06a", ink: "#260f17", muted: "#a8959a" },
  plum: { name: "Plum silk", about: "Mauve, pearl and rose gold", primary: "#ecdfe9", secondary: "#f7f3f6", accent: "#a4708f", gold: "#c69a7c", ink: "#1f1423", muted: "#9d929c" },
  celadon: { name: "Celadon", about: "Korean glaze green and warm ivory", primary: "#dfe9e0", secondary: "#f6f4ec", accent: "#7c9c84", gold: "#bfa267", ink: "#12201b", muted: "#92998f" },
  pearl: { name: "Pearl & silver", about: "Cool white, soft silver and slate", primary: "#e9ecf1", secondary: "#f7f8fa", accent: "#8795a8", gold: "#b7a98a", ink: "#151a22", muted: "#949ba6" },
  hanbok: { name: "Hanbok", about: "Coral, jade and ivory silk", primary: "#fbe0d9", secondary: "#f8f5ec", accent: "#d9705f", gold: "#b99a55", ink: "#1d1a1c", muted: "#a0968f" },
  lavender: { name: "Lavender milk", about: "Pale violet and warm gold", primary: "#e8e2f4", secondary: "#f8f6fb", accent: "#8d78b8", gold: "#c5a263", ink: "#1b1628", muted: "#9791a5" },
  peach: { name: "Peach sorbet", about: "Peach, apricot and cream", primary: "#fde3d3", secondary: "#fdf7f0", accent: "#dd8a60", gold: "#cda152", ink: "#27180f", muted: "#a8968a" },
  sakura: { name: "Cherry blossom", about: "Clear pink with white petals", primary: "#fbdfe8", secondary: "#fdf6f8", accent: "#d76f92", gold: "#cfa06f", ink: "#27131b", muted: "#a8939b" },
  matcha: { name: "Matcha", about: "Tea green, oat and bamboo", primary: "#e2ead3", secondary: "#f7f6ec", accent: "#7d9450", gold: "#b89a4e", ink: "#182012", muted: "#94998a" },
  ocean: { name: "Jeju ocean", about: "Deep sea blue and pale sand", primary: "#d9e8ee", secondary: "#f6f4ee", accent: "#3f86a0", gold: "#c4a066", ink: "#0e1f28", muted: "#8b979c" },
  mocha: { name: "Mocha", about: "Coffee, milk and caramel", primary: "#ecdfd3", secondary: "#f8f3ed", accent: "#9a6b4b", gold: "#c59a5b", ink: "#21160f", muted: "#9b8e84" },
  ruby: { name: "Ruby night", about: "Wine red, rose and gold", primary: "#f3d9dc", secondary: "#fbf3f2", accent: "#a62f46", gold: "#cda15a", ink: "#230a11", muted: "#a28f92" },
  sage: { name: "Sage & clay", about: "Grey green with baked clay", primary: "#e0e6dd", secondary: "#f6f4ef", accent: "#b0745a", gold: "#b99d63", ink: "#1a1f1b", muted: "#959a92" },
  honey: { name: "Honey propolis", about: "Honey, amber and warm cream", primary: "#f9e8c4", secondary: "#fdf8ec", accent: "#c98a2b", gold: "#d2a33f", ink: "#251a0b", muted: "#a39780" },
  mint: { name: "Fresh mint", about: "Mint, white and soft gold", primary: "#d8efe6", secondary: "#f5faf7", accent: "#3f9c80", gold: "#c2a463", ink: "#0f211c", muted: "#8c9b95" },
  sky: { name: "Clear sky", about: "Airy blue and pearl", primary: "#dceafa", secondary: "#f6f9fd", accent: "#4d86c6", gold: "#c3a56d", ink: "#111c2b", muted: "#8f99a6" },
  terracotta: { name: "Terracotta", about: "Burnt clay, sand and olive gold", primary: "#f4dccb", secondary: "#faf4ec", accent: "#b85c38", gold: "#b1954c", ink: "#23140d", muted: "#a1917f" },
  midnight: { name: "Midnight luxe", about: "Navy, champagne and ivory", primary: "#dfe3ee", secondary: "#f8f6f1", accent: "#3d4f80", gold: "#cbaa6b", ink: "#0e1424", muted: "#9094a1" },
  berry: { name: "Berry tint", about: "Berry lips on soft mauve", primary: "#f3dbe7", secondary: "#fbf5f8", accent: "#a93c74", gold: "#c99f70", ink: "#240e1a", muted: "#a2909a" },
  sand: { name: "Quiet sand", about: "Beige, stone and brushed brass", primary: "#ebe4d8", secondary: "#f8f5ef", accent: "#a48a68", gold: "#b99655", ink: "#1e1a15", muted: "#999185" },
  aqua: { name: "Aqua glow", about: "Hyaluronic blue green", primary: "#d5edf0", secondary: "#f4fafa", accent: "#2f97a4", gold: "#c1a566", ink: "#0c2024", muted: "#8a999b" },
};
export const DEFAULT_THEME: Theme = PRESETS.rose!;

type Rgb = [number, number, number];
const rgb = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
const hex = (c: Rgb) => `#${c.map((n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, "0")).join("")}`;
export const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return hex([0, 1, 2].map((i) => x[i]! + (y[i]! - x[i]!) * t) as Rgb); };
const lum = (h: string) => { const [r, g, b] = rgb(h).map((n) => { const c = n / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as Rgb; return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** Moves a colour toward a target until it reads clearly on a background, whatever the admin picked. */
export const legible = (c: string, on: string, toward: string, min: number) => { for (let t = 0; t <= 1; t += 0.04) { const m = mix(c, toward, t); if (contrast(m, on) >= min) return m; } return toward; };

export function themeColors(t: Theme) {
  const ink = legible(t.ink, "#ffffff", "#000000", 12);
  // Small text also sits on the darkest pale surface.
  const pale = lum(t.primary) < lum(t.secondary) ? t.primary : t.secondary, page = lum(pale) > 0.6 ? pale : mix(pale, "#ffffff", 0.6);
  const blush = lum(t.primary) > 0.55 ? t.primary : mix(t.primary, "#ffffff", 0.72), ivory = lum(t.secondary) > 0.55 ? t.secondary : mix(t.secondary, "#ffffff", 0.8);
  const deep = legible(mix(t.accent, ink, 0.28), page, ink, 4.7);
  return {
    blush, ivory, clay: t.accent, "clay-deep": deep, gold: t.gold, "gold-soft": mix(t.gold, "#ffffff", 0.62), ink, "ink-soft": mix(ink, deep, 0.34), stone: t.muted,
    smoke: legible(mix(t.muted, ink, 0.4), page, ink, 4.7), line: mix(mix(ivory, blush, 0.5), t.muted, 0.26), petal: mix(blush, t.accent, 0.34), glow: mix(ivory, t.gold, 0.2), mist: mix("#ffffff", ivory, 0.55),
  };
}
/** The same palette at night. Text and surfaces trade places, so every component works in both without its own rules. */
export function darkColors(t: Theme): Record<string, string> {
  const white = legible(mix(t.ink, "#000000", 0.2), "#ffffff", "#000000", 16.5), ink = mix(t.secondary, "#ffffff", 0.45);
  const ivory = mix(white, t.primary, 0.08), blush = mix(white, t.accent, 0.2), lift = mix(white, t.primary, 0.12);
  const top = lum(blush) > lum(lift) ? blush : lift;
  return {
    white, ink, ivory, blush, clay: t.accent, "clay-deep": legible(mix(t.accent, "#ffffff", 0.3), top, "#ffffff", 4.7), gold: t.gold, "gold-soft": mix(t.gold, white, 0.5), "ink-soft": mix(ink, t.accent, 0.25),
    stone: mix(t.muted, white, 0.2), smoke: legible(mix(t.muted, ink, 0.35), top, "#ffffff", 4.9), line: mix(white, ink, 0.17), petal: mix(white, t.accent, 0.34), glow: mix(white, t.gold, 0.26), mist: mix(white, t.primary, 0.04),
    good: "#8fcfa6", warn: "#e5b65f", bad: "#f2938d", sky: "#93c4e6", plum: "#d9a6d5", "good-soft": mix(white, "#5fae7c", 0.2), "warn-soft": mix(white, "#d99a2b", 0.2), "bad-soft": mix(white, "#d9534c", 0.22), "sky-soft": mix(white, "#4b93c4", 0.22), "plum-soft": mix(white, "#a964a5", 0.22),
  };
}
const FIXED = { white: "#ffffff", good: "#3f6b4f", warn: "#8a5a12", bad: "#a3322f", sky: "#2f5d7c", plum: "#6d3f6b", "good-soft": "#e4efe6", "warn-soft": "#fbeed6", "bad-soft": "#fae6e4", "sky-soft": "#e2edf4", "plum-soft": "#f1e5f0" };
const vars = (c: object) => Object.entries(c).map(([k, v]) => `--color-${k}:${v}`).join(";");
/** `.lacquer` and `.keep` stay as they are by day: dark panels with light text, and words placed on photographs. */
export const themeCss = (t: Theme, scope = ":root") => `${scope}{${vars(themeColors(t))}}` + (scope === ":root" ? `html[data-theme=dark]{color-scheme:dark;${vars(darkColors(t))}}html[data-theme=dark] :is(.lacquer,.keep){${vars({ ...themeColors(t), ...FIXED })}}` : "");
