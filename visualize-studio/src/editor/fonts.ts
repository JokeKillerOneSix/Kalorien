import config from '../visualize.config';
import { getSetting } from '../ai/settings';

export interface FontInfo {
  family: string;
  category: 'Serifenlos' | 'Serif' | 'Display' | 'Handschrift' | 'Monospace';
  weights: number[];
}

const sans = (family: string, weights = [300, 400, 500, 600, 700, 800]): FontInfo => ({ family, category: 'Serifenlos', weights });
const serif = (family: string, weights = [400, 500, 600, 700]): FontInfo => ({ family, category: 'Serif', weights });
const display = (family: string, weights = [400]): FontInfo => ({ family, category: 'Display', weights });
const hand = (family: string, weights = [400]): FontInfo => ({ family, category: 'Handschrift', weights });
const mono = (family: string, weights = [400, 500, 700]): FontInfo => ({ family, category: 'Monospace', weights });

/** Kuratierte Auswahl beliebter Google Fonts. */
export const CURATED_FONTS: FontInfo[] = [
  sans('Inter', [300, 400, 500, 600, 700, 800, 900]),
  sans('Poppins', [300, 400, 500, 600, 700, 800, 900]),
  sans('Montserrat', [300, 400, 500, 600, 700, 800, 900]),
  sans('DM Sans', [400, 500, 700]),
  sans('Manrope'),
  sans('Outfit', [300, 400, 500, 600, 700, 800, 900]),
  sans('Space Grotesk', [300, 400, 500, 600, 700]),
  sans('Plus Jakarta Sans'),
  sans('Work Sans', [300, 400, 500, 600, 700, 800, 900]),
  sans('Raleway', [300, 400, 500, 600, 700, 800, 900]),
  sans('Lato', [300, 400, 700, 900]),
  sans('Open Sans'),
  sans('Roboto', [300, 400, 500, 700, 900]),
  sans('Nunito', [300, 400, 600, 700, 800, 900]),
  sans('Rubik', [300, 400, 500, 600, 700, 800, 900]),
  sans('Sora', [300, 400, 500, 600, 700, 800]),
  sans('Archivo', [300, 400, 500, 600, 700, 800, 900]),
  sans('Barlow Condensed', [300, 400, 500, 600, 700, 800, 900]),
  sans('Oswald', [300, 400, 500, 600, 700]),
  sans('Bebas Neue', [400]),
  serif('Playfair Display', [400, 500, 600, 700, 800, 900]),
  serif('DM Serif Display', [400]),
  serif('Fraunces', [300, 400, 500, 600, 700, 800, 900]),
  serif('Cormorant Garamond', [300, 400, 500, 600, 700]),
  serif('Libre Baskerville', [400, 700]),
  serif('Lora'),
  serif('Merriweather', [300, 400, 700, 900]),
  serif('EB Garamond', [400, 500, 600, 700, 800]),
  serif('Instrument Serif', [400]),
  serif('Bodoni Moda', [400, 500, 600, 700, 800, 900]),
  display('Abril Fatface'),
  display('Anton'),
  display('Archivo Black'),
  display('Righteous'),
  display('Bungee'),
  display('Monoton'),
  display('Shrikhand'),
  display('Syne', [400, 500, 600, 700, 800]),
  display('Unbounded', [300, 400, 500, 600, 700, 800, 900]),
  hand('Caveat', [400, 500, 600, 700]),
  hand('Dancing Script', [400, 500, 600, 700]),
  hand('Pacifico'),
  hand('Great Vibes'),
  hand('Kalam', [300, 400, 700]),
  hand('Permanent Marker'),
  hand('Satisfy'),
  mono('JetBrains Mono', [300, 400, 500, 700, 800]),
  mono('Space Mono', [400, 700]),
  mono('IBM Plex Mono', [300, 400, 500, 600, 700]),
];

export const SYSTEM_FONTS = ['Arial', 'Georgia', 'Times New Roman', 'Courier New', 'Verdana'];

let fullList: FontInfo[] | null = null;

/** Lädt mit Google-Fonts-API-Schlüssel die komplette Liste, sonst die Auswahl. */
export async function getFontList(): Promise<FontInfo[]> {
  if (fullList) return fullList;
  const key = getSetting('googleFontsKey') || config.googleFonts.apiKey;
  if (!key) return CURATED_FONTS;
  try {
    const res = await fetch(`https://www.googleapis.com/webfonts/v1/webfonts?sort=popularity&key=${encodeURIComponent(key)}`);
    if (!res.ok) throw new Error(String(res.status));
    const json = await res.json();
    const map: Record<string, FontInfo['category']> = {
      'sans-serif': 'Serifenlos', serif: 'Serif', display: 'Display', handwriting: 'Handschrift', monospace: 'Monospace',
    };
    fullList = (json.items as { family: string; category: string; variants: string[] }[]).map((it) => ({
      family: it.family,
      category: map[it.category] ?? 'Display',
      weights: Array.from(new Set(it.variants.map((v) => (v === 'regular' || v === 'italic' ? 400 : parseInt(v))).filter((n) => !Number.isNaN(n)))).sort(),
    }));
    return fullList;
  } catch {
    return CURATED_FONTS;
  }
}

const loaded = new Map<string, Promise<void>>();
const previewLoaded = new Set<string>();

function findFont(family: string): FontInfo | undefined {
  return (fullList ?? CURATED_FONTS).find((f) => f.family === family) ?? CURATED_FONTS.find((f) => f.family === family);
}

/** Lädt eine Schrift (alle Stärken) und wartet, bis sie verfügbar ist. */
export function loadFont(family: string): Promise<void> {
  if (SYSTEM_FONTS.includes(family)) return Promise.resolve();
  const cached = loaded.get(family);
  if (cached) return cached;
  const info = findFont(family);
  const weights = info?.weights?.length ? info.weights : [400, 700];
  const href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, '+')}:wght@${weights.join(';')}&display=swap`;
  const p = new Promise<void>((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.onload = async () => {
      try {
        await Promise.all(weights.map((w) => document.fonts.load(`${w} 40px "${family}"`)));
      } catch { /* Schrift fehlt – Browser nutzt Ersatzschrift */ }
      resolve();
    };
    link.onerror = () => resolve();
    document.head.appendChild(link);
  });
  loaded.set(family, p);
  return p;
}

/** Lädt nur die Buchstaben des Schriftnamens – für die Live-Vorschau in der Liste. */
export function loadFontPreview(family: string) {
  if (previewLoaded.has(family) || loaded.has(family) || SYSTEM_FONTS.includes(family)) return;
  previewLoaded.add(family);
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, '+')}&text=${encodeURIComponent(family + 'Aa')}&display=swap`;
  document.head.appendChild(link);
}

export function fontWeights(family: string) {
  return findFont(family)?.weights ?? [400, 700];
}

export const WEIGHT_LABELS: Record<number, string> = {
  100: 'Hauchdünn', 200: 'Extraleicht', 300: 'Leicht', 400: 'Normal', 500: 'Medium',
  600: 'Halbfett', 700: 'Fett', 800: 'Extrafett', 900: 'Schwarz',
};
