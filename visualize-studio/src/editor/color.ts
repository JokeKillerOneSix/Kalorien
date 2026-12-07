// Farb-Hilfen: Umrechnung, Paletten, Kontrast und Farbauslese aus Bildern

export type RGB = [number, number, number];

export function hexToRgb(hex: string): RGB {
  let h = hex.replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: RGB): string {
  return '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}

/** Wandelt beliebige CSS-Farbangaben (rgb(), rgba(), #abc) in Hex um. */
export function toHex(color: unknown, fallback = '#000000'): string {
  if (typeof color !== 'string' || !color) return fallback;
  if (color.startsWith('#')) return color.length === 4 ? rgbToHex(hexToRgb(color)) : color.slice(0, 7);
  const m = color.match(/rgba?\(([^)]+)\)/);
  if (m) {
    const [r, g, b] = m[1].split(',').map((s) => parseFloat(s));
    return rgbToHex([r, g, b]);
  }
  return fallback;
}

export function rgbToHsl([r, g, b]: RGB): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s * 100, l * 100];
}

export function hslToRgb(h: number, s: number, l: number): RGB {
  h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

export const hsl = (h: number, s: number, l: number) => rgbToHex(hslToRgb(h, s, l));

export type PaletteMode = 'harmonisch' | 'komplementaer' | 'monochrom' | 'triadisch';

export const PALETTE_MODES: { id: PaletteMode; label: string }[] = [
  { id: 'harmonisch', label: 'Harmonisch' },
  { id: 'komplementaer', label: 'Komplementär' },
  { id: 'monochrom', label: 'Monochrom' },
  { id: 'triadisch', label: 'Triadisch' },
];

/** Erzeugt 5 Farben aus einer Grundfarbe. */
export function generatePalette(base: string, mode: PaletteMode): string[] {
  const [h, s, l] = rgbToHsl(hexToRgb(base));
  switch (mode) {
    case 'harmonisch':
      return [hsl(h - 40, s, l + 10), hsl(h - 20, s, l + 5), base, hsl(h + 20, s, l - 5), hsl(h + 40, s, l - 12)];
    case 'komplementaer':
      return [hsl(h, s * 0.4, 95), base, hsl(h, s, Math.max(15, l - 25)), hsl(h + 180, s, l), hsl(h + 180, s * 0.8, Math.min(85, l + 20))];
    case 'monochrom':
      return [hsl(h, s, 94), hsl(h, s, 78), hsl(h, s, 58), hsl(h, s, 38), hsl(h, s, 18)];
    case 'triadisch':
      return [hsl(h, s * 0.3, 96), base, hsl(h + 120, s, l), hsl(h + 240, s, l), hsl(h, s, 15)];
  }
}

export function randomBaseColor(): string {
  return hsl(Math.random() * 360, 55 + Math.random() * 30, 45 + Math.random() * 15);
}

// ---------- Kontrast nach WCAG 2.1 ----------

function channel(v: number) {
  v /= 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

export function luminance(rgb: RGB) {
  return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
}

export function contrastRatio(a: string | RGB, b: string | RGB) {
  const la = luminance(typeof a === 'string' ? hexToRgb(a) : a);
  const lb = luminance(typeof b === 'string' ? hexToRgb(b) : b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

export function readableOn(bg: string) {
  return contrastRatio(bg, '#111111') >= contrastRatio(bg, '#ffffff') ? '#111111' : '#ffffff';
}

// ---------- Farbpalette aus Bild (k-Means) ----------

export function extractPalette(source: CanvasImageSource, count = 5): string[] {
  const size = 80;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(source, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;
  const pts: RGB[] = [];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue; // transparente Pixel überspringen
    pts.push([data[i], data[i + 1], data[i + 2]]);
  }
  if (!pts.length) return [];
  // Startzentren gleichmäßig über die nach Helligkeit sortierten Pixel verteilen
  const sorted = [...pts].sort((a, b) => luminance(a) - luminance(b));
  let centers: RGB[] = Array.from({ length: count }, (_, i) => sorted[Math.floor(((i + 0.5) / count) * sorted.length)]);
  let assign = new Array(pts.length).fill(0);
  for (let iter = 0; iter < 12; iter++) {
    assign = pts.map((p) => {
      let best = 0, bd = Infinity;
      centers.forEach((c2, j) => {
        const d = (p[0] - c2[0]) ** 2 + (p[1] - c2[1]) ** 2 + (p[2] - c2[2]) ** 2;
        if (d < bd) { bd = d; best = j; }
      });
      return best;
    });
    centers = centers.map((c2, j) => {
      let r = 0, g = 0, b = 0, n = 0;
      pts.forEach((p, i) => { if (assign[i] === j) { r += p[0]; g += p[1]; b += p[2]; n++; } });
      return n ? [r / n, g / n, b / n] : c2;
    });
  }
  const counts = centers.map((_, j) => assign.filter((a) => a === j).length);
  return centers
    .map((c2, j) => ({ hex: rgbToHex(c2), n: counts[j] }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .map((x) => x.hex)
    .filter((hex, i, arr) => arr.indexOf(hex) === i);
}

/** Sortiert eine Palette von hell nach dunkel. */
export function byLightness(colors: string[]) {
  return [...colors].sort((a, b) => luminance(hexToRgb(b)) - luminance(hexToRgb(a)));
}
