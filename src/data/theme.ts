// A project can carry its own colours. Set four of them under "theme" in its front matter and the page follows.
export interface Theme { ground: string; mark: string; text: string; button: string }
const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** The theme as CSS variables. The build stops if a colour would be hard to read. */
export const themeStyle = (t: Theme, id: string) => {
  const check = (name: string, a: string, b: string, min: number) => { const c = contrast(a, b); if (c < min) throw new Error(`Theme of ${id}: ${name} has a contrast of ${c.toFixed(1)}. It needs ${min}.`); };
  check('text on ground', t.text, t.ground, 4.5); check('white on button', '#ffffff', t.button, 4.5); check('mark on ground', t.mark, t.ground, 3); check('body text on ground', '#b4bac3', t.ground, 7);
  const lift = (n: number) => `color-mix(in oklab, ${t.ground}, #ffffff ${n}%)`;
  return `--ground:${t.ground};--surface:${lift(3)};--surface-2:${lift(6)};--surface-3:${lift(10)};--line:${lift(15)};--deep:color-mix(in oklab, ${t.ground}, #000000 45%);--mark:${t.mark};--red-text:${t.text};--red:${t.button}`;
};
