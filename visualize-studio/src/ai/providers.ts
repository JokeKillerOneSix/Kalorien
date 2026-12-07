/**
 * Austauschbare KI-Anbindungen. Jede Funktion liest Anbieter und Schlüssel
 * aus visualize.config.ts bzw. den Einstellungen in der App. Weitere Anbieter
 * lassen sich ergänzen, indem man einen neuen Zweig im jeweiligen switch anlegt.
 */
import config from '../visualize.config';
import type { BackgroundProvider, ImageProvider, LayoutProvider } from '../visualize.config';
import { getSetting } from './settings';
import type { DesignSpec } from '../editor/spec';

export class AiError extends Error {}

export function imageSettings() {
  return {
    provider: (getSetting('imageProvider') || config.imageGeneration.provider) as ImageProvider,
    apiKey: getSetting('imageKey') || config.imageGeneration.apiKey,
  };
}

export function bgSettings() {
  return {
    provider: (getSetting('bgProvider') || config.backgroundRemoval.provider) as BackgroundProvider,
    apiKey: getSetting('bgKey') || config.backgroundRemoval.apiKey,
  };
}

export function layoutSettings() {
  return {
    provider: (getSetting('layoutProvider') || config.layoutSuggestions.provider) as LayoutProvider,
    apiKey: getSetting('layoutKey') || config.layoutSuggestions.apiKey,
  };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

async function failText(res: Response) {
  try {
    const j = await res.json();
    return j?.error?.message || j?.errors?.[0]?.title || j?.message || JSON.stringify(j);
  } catch {
    return `${res.status} ${res.statusText}`;
  }
}

// ---------- Text zu Bild ----------

export async function textToImage(prompt: string, aspect: 'square' | 'portrait' | 'landscape'): Promise<string> {
  const { provider, apiKey } = imageSettings();
  if (provider === 'none') throw new AiError('Bild-KI ist ausgeschaltet. Wähle unter Einstellungen einen Anbieter.');
  if (!apiKey) throw new AiError('Für „Text zu Bild“ fehlt der API-Schlüssel. Trage ihn in visualize.config.ts oder unter Einstellungen ein.');

  if (provider === 'openai') {
    const size = aspect === 'portrait' ? '1024x1536' : aspect === 'landscape' ? '1536x1024' : '1024x1024';
    const res = await fetch(`${config.imageGeneration.baseUrl}/images/generations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: config.imageGeneration.model || 'gpt-image-1', prompt, size, n: 1 }),
    });
    if (!res.ok) throw new AiError(`Bild konnte nicht erzeugt werden: ${await failText(res)}`);
    const json = await res.json();
    const item = json.data?.[0];
    if (item?.b64_json) return `data:image/png;base64,${item.b64_json}`;
    if (item?.url) return blobToDataUrl(await (await fetch(item.url)).blob());
    throw new AiError('Die Antwort enthielt kein Bild.');
  }

  // Stability AI
  const form = new FormData();
  form.append('prompt', prompt);
  form.append('output_format', 'png');
  form.append('aspect_ratio', aspect === 'portrait' ? '2:3' : aspect === 'landscape' ? '3:2' : '1:1');
  const model = config.imageGeneration.model === 'ultra' ? 'ultra' : 'core';
  const res = await fetch(`https://api.stability.ai/v2beta/stable-image/generate/${model}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, Accept: 'image/*' },
    body: form,
  });
  if (!res.ok) throw new AiError(`Bild konnte nicht erzeugt werden: ${await failText(res)}`);
  return blobToDataUrl(await res.blob());
}

// ---------- Hintergrund entfernen ----------

export async function removeBackground(imageDataUrl: string): Promise<string> {
  const { provider, apiKey } = bgSettings();
  if (provider === 'none') throw new AiError('Hintergrund-Entfernung ist ausgeschaltet.');
  if (!apiKey) throw new AiError('Für „Hintergrund entfernen“ fehlt der API-Schlüssel (remove.bg). Trage ihn in visualize.config.ts oder unter Einstellungen ein.');
  const blob = await (await fetch(imageDataUrl)).blob();
  const form = new FormData();
  form.append('image_file', blob, 'bild.png');
  form.append('size', 'auto');
  const res = await fetch(`${config.backgroundRemoval.baseUrl}/removebg`, {
    method: 'POST',
    headers: { 'X-Api-Key': apiKey },
    body: form,
  });
  if (!res.ok) throw new AiError(`Hintergrund konnte nicht entfernt werden: ${await failText(res)}`);
  return blobToDataUrl(await res.blob());
}

// ---------- Layout-Vorschläge ----------

export interface LayoutInput {
  heading: string;
  body: string;
  hasImage: boolean;
  palette: string[];
  width: number;
  height: number;
}

const LAYOUT_SCHEMA_HINT = `Antworte nur mit JSON: ein Array aus genau 3 Objekten dieses Formats:
{"name": string (kurz, deutsch),
 "background": "#rrggbb",
 "backgroundImage": boolean (true = Bild füllt die ganze Fläche),
 "overlay": {"color": "#rrggbb", "opacity": 0..0.8} | null,
 "elements": [
   {"type":"image","x":0..1,"y":0..1,"w":0..1,"h":0..1,"mask":"none"|"rounded"|"circle"|"arch"},
   {"type":"rect"|"circle","x":..,"y":..,"w":..,"h":..,"fill":"#rrggbb","opacity":0..1,"radius":0..80},
   {"type":"text","role":"heading"|"body"|"label","text":string,"x":..,"y":..,"w":..,
    "size": Schriftgröße in Tausendstel der kürzeren Seite (Überschrift 60–160, Text 24–44),
    "font": Name einer Google-Schrift,"weight":100..900,"color":"#rrggbb",
    "align":"left"|"center"|"right","lineHeight":0.9..1.6,"spacing":-50..300,"uppercase":boolean}
 ]}
x/y/w/h sind Anteile der Fläche (0 = links/oben, 1 = rechts/unten). Halte Texte innerhalb der Fläche, sorge für guten Kontrast und mach die drei Varianten deutlich unterschiedlich.`;

export async function suggestLayouts(input: LayoutInput): Promise<DesignSpec[]> {
  const { provider, apiKey } = layoutSettings();
  if (provider === 'local' || !apiKey) return localLayouts(input);

  const res = await fetch(`${config.layoutSuggestions.baseUrl}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: config.layoutSuggestions.model,
      max_tokens: 4000,
      system: 'Du bist ein erfahrener Grafikdesigner. Du entwirfst klare, moderne Layouts für Social Media, Poster und Folien.',
      messages: [{
        role: 'user',
        content: `Format: ${input.width}×${input.height} px.\nÜberschrift: ${JSON.stringify(input.heading)}\nText: ${JSON.stringify(input.body)}\nBild vorhanden: ${input.hasImage ? 'ja (nutze genau ein image-Element oder backgroundImage)' : 'nein (kein image-Element)'}\nFarbpalette: ${input.palette.join(', ')}\n\n${LAYOUT_SCHEMA_HINT}`,
      }],
    }),
  });
  if (!res.ok) throw new AiError(`Layout-KI nicht erreichbar: ${await failText(res)}`);
  const json = await res.json();
  const text: string = (json.content ?? []).filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('');
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) throw new AiError('Die KI hat kein gültiges Layout geliefert.');
  const specs = JSON.parse(match[0]) as DesignSpec[];
  return specs.slice(0, 3).map((s) => ({ ...s, overlay: s.overlay ?? undefined, elements: (s.elements ?? []).filter(Boolean) }));
}

/** Regelbasierte Layouts ohne Internet – funktionieren immer. */
export function localLayouts({ heading, body, hasImage, palette, width, height }: LayoutInput): DesignSpec[] {
  const sorted = [...palette].sort((a, b) => lum(b) - lum(a));
  const light = sorted[0] ?? '#f5f3ef';
  const dark = sorted[sorted.length - 1] ?? '#151515';
  const accent = palette.find((c) => c !== light && c !== dark) ?? '#5b5bf6';
  const portrait = height > width * 1.2;
  const landscape = width > height * 1.2;
  const h = heading || 'Deine Überschrift';
  const b = body || 'Ein kurzer Satz, der neugierig macht.';

  const full: DesignSpec = hasImage
    ? {
        name: 'Vollbild', background: dark, backgroundImage: true, overlay: { color: '#000000', opacity: 0.38 },
        elements: [
          { type: 'rect', x: 0.08, y: portrait ? 0.62 : 0.56, w: 0.1, h: 0.008, fill: accent },
          { type: 'text', role: 'heading', text: h, x: 0.08, y: portrait ? 0.65 : 0.6, w: 0.84, size: 110, font: 'Poppins', weight: 800, color: '#ffffff', lineHeight: 1.02 },
          { type: 'text', role: 'body', text: b, x: 0.08, y: portrait ? 0.84 : 0.84, w: 0.8, size: 32, font: 'Poppins', weight: 400, color: '#ffffff', lineHeight: 1.35 },
        ],
      }
    : {
        name: 'Vollfläche', background: accent,
        elements: [
          { type: 'circle', x: 0.55, y: -0.12, w: 0.7, h: 0.7, fill: light, opacity: 0.18 },
          { type: 'text', role: 'heading', text: h, x: 0.08, y: 0.45, w: 0.84, size: 120, font: 'Poppins', weight: 800, color: '#ffffff', lineHeight: 1.0 },
          { type: 'text', role: 'body', text: b, x: 0.08, y: 0.8, w: 0.8, size: 32, font: 'Poppins', weight: 400, color: '#ffffff', lineHeight: 1.35 },
        ],
      };

  const split: DesignSpec = landscape
    ? {
        name: 'Geteilt', background: light,
        elements: [
          hasImage ? { type: 'image', x: 0.5, y: 0, w: 0.5, h: 1 } : { type: 'rect', x: 0.5, y: 0, w: 0.5, h: 1, fill: accent },
          { type: 'text', role: 'label', text: 'Neu', x: 0.07, y: 0.18, w: 0.4, size: 30, font: 'DM Sans', weight: 700, color: accent, uppercase: true, spacing: 200 },
          { type: 'text', role: 'heading', text: h, x: 0.07, y: 0.28, w: 0.4, size: 100, font: 'Fraunces', weight: 600, color: dark, lineHeight: 1.05 },
          { type: 'text', role: 'body', text: b, x: 0.07, y: 0.7, w: 0.38, size: 34, font: 'DM Sans', weight: 400, color: dark, lineHeight: 1.4 },
        ],
      }
    : {
        name: 'Geteilt', background: light,
        elements: [
          hasImage ? { type: 'image', x: 0, y: 0, w: 1, h: 0.55 } : { type: 'rect', x: 0, y: 0, w: 1, h: 0.55, fill: accent },
          { type: 'text', role: 'heading', text: h, x: 0.08, y: 0.61, w: 0.84, size: 92, font: 'Fraunces', weight: 600, color: dark, lineHeight: 1.05 },
          { type: 'text', role: 'body', text: b, x: 0.08, y: portrait ? 0.8 : 0.84, w: 0.84, size: 32, font: 'DM Sans', weight: 400, color: dark, lineHeight: 1.4 },
        ],
      };

  const imgSize = landscape ? { w: 0.3, h: 0.3 * (width / height) } : { w: 0.5, h: 0.5 * (width / height) };
  const framed: DesignSpec = {
    name: 'Zentriert', background: dark,
    elements: [
      ...(hasImage
        ? [{ type: 'image' as const, x: 0.5 - imgSize.w / 2, y: 0.1, w: imgSize.w, h: imgSize.h, mask: 'circle' as const }]
        : [{ type: 'circle' as const, x: 0.5 - imgSize.w / 2, y: 0.1, w: imgSize.w, h: imgSize.h, fill: accent }]),
      { type: 'text', role: 'heading', text: h, x: 0.1, y: 0.12 + imgSize.h + 0.05, w: 0.8, size: 90, font: 'Space Grotesk', weight: 700, color: light, align: 'center', lineHeight: 1.05 },
      { type: 'text', role: 'body', text: b, x: 0.15, y: Math.min(0.86, 0.12 + imgSize.h + 0.25), w: 0.7, size: 30, font: 'Space Grotesk', weight: 400, color: light, align: 'center', lineHeight: 1.4 },
    ],
  };
  return [full, split, framed];
}

function lum(hex: string) {
  const n = parseInt(hex.replace('#', ''), 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
}
