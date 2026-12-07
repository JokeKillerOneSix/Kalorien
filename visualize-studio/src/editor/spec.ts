import { Circle, FabricImage, FabricObject, Rect, StaticCanvas, Textbox } from 'fabric';
import type { Editor, MaskType } from './Editor';
import { DEFAULT_ADJUST } from './Editor';
import { loadFont } from './fonts';

/**
 * Ein Design als Beschreibung: Positionen sind Anteile der Fläche (0 … 1),
 * Schriftgrößen sind Tausendstel der kürzeren Seite. So passt dieselbe
 * Beschreibung auf jedes Format. Vorlagen und KI-Layouts nutzen dieses Format.
 */
export interface SpecText {
  type: 'text';
  role?: 'heading' | 'body' | 'label';
  text: string;
  x: number; y: number; w: number;
  size: number;
  font: string;
  weight?: number;
  color: string;
  align?: 'left' | 'center' | 'right';
  lineHeight?: number;
  spacing?: number;
  uppercase?: boolean;
  background?: string;
}

export interface SpecShape {
  type: 'rect' | 'circle';
  x: number; y: number; w: number; h: number;
  fill: string;
  opacity?: number;
  radius?: number;
}

export interface SpecImage {
  type: 'image';
  x: number; y: number; w: number; h: number;
  mask?: MaskType;
  src?: string;
}

export type SpecElement = SpecText | SpecShape | SpecImage;

export interface DesignSpec {
  name: string;
  background: string;
  backgroundImage?: boolean;
  overlay?: { color: string; opacity: number };
  elements: SpecElement[];
}

async function buildObjects(spec: DesignSpec, W: number, H: number, imageSrc?: string) {
  const unit = Math.min(W, H) / 1000;
  const objs: FabricObject[] = [];
  const meta = (kind: 'text' | 'image' | 'shape' | 'overlay', name: string) => ({ vsId: crypto.randomUUID?.() ?? String(Math.random()), vsMeta: { kind, name } });

  if (spec.backgroundImage && imageSrc) {
    const img = await FabricImage.fromURL(imageSrc, { crossOrigin: 'anonymous' });
    const s = Math.max(W / img.width, H / img.height);
    img.set({ scaleX: s, scaleY: s, originX: 'center', originY: 'center', left: W / 2, top: H / 2 });
    Object.assign(img, meta('image', 'Hintergrundbild'));
    img.vsMeta = { kind: 'image', name: 'Hintergrundbild', isBackground: true, locked: true, mask: 'none', adjust: { ...DEFAULT_ADJUST }, crop: { l: 0, t: 0, r: 0, b: 0 } };
    img.set({ lockMovementX: true, lockMovementY: true, lockScalingX: true, lockScalingY: true, lockRotation: true, hasControls: false });
    objs.push(img);
  }
  if (spec.overlay) {
    const ov = new Rect({ left: 0, top: 0, width: W, height: H, fill: spec.overlay.color, opacity: spec.overlay.opacity, selectable: false, evented: false });
    Object.assign(ov, meta('overlay', 'Farb-Overlay'));
    ov.vsMeta = { kind: 'overlay', name: 'Farb-Overlay', locked: true };
    objs.push(ov);
  }

  let tCount = 0, sCount = 0;
  for (const el of spec.elements) {
    if (el.type === 'text') {
      await loadFont(el.font);
      const t = new Textbox(el.uppercase ? el.text.toUpperCase() : el.text, {
        left: el.x * W, top: el.y * H, width: el.w * W,
        fontSize: Math.max(8, el.size * unit),
        fontFamily: el.font,
        fontWeight: el.weight ?? 400,
        fill: el.color,
        textAlign: el.align ?? 'left',
        lineHeight: el.lineHeight ?? 1.15,
        charSpacing: el.spacing ?? 0,
        backgroundColor: el.background ?? '',
      });
      Object.assign(t, meta('text', ''));
      t.vsMeta = { kind: 'text', name: el.role === 'heading' ? 'Überschrift' : el.role === 'label' ? 'Label' : `Text ${++tCount}`, curve: 0, gradient: null };
      objs.push(t);
    } else if (el.type === 'image') {
      const src = el.src ?? imageSrc;
      if (!src) {
        const ph = new Rect({ left: el.x * W, top: el.y * H, width: el.w * W, height: el.h * H, fill: '#d9d9e3' });
        Object.assign(ph, meta('shape', 'Bildplatzhalter'));
        objs.push(ph);
        continue;
      }
      const img = await FabricImage.fromURL(src, { crossOrigin: 'anonymous' });
      // Bild füllt den Rahmen (zuschneiden statt verzerren)
      const bw = el.w * W, bh = el.h * H;
      const ratio = bw / bh, imgRatio = img.width / img.height;
      const nw = img.width, nh = img.height;
      let crop = { l: 0, t: 0, r: 0, b: 0 };
      if (imgRatio > ratio) {
        const cut = (1 - ratio / imgRatio) / 2;
        crop = { l: cut, t: 0, r: cut, b: 0 };
      } else {
        const cut = (1 - imgRatio / ratio) / 2;
        crop = { l: 0, t: cut, r: 0, b: cut };
      }
      img.set({ cropX: crop.l * nw, cropY: crop.t * nh, width: nw * (1 - crop.l - crop.r), height: nh * (1 - crop.t - crop.b) });
      const s = bw / img.width;
      img.set({ scaleX: s, scaleY: s, left: el.x * W, top: el.y * H });
      img.vsId = crypto.randomUUID?.() ?? String(Math.random());
      img.vsMeta = { kind: 'image', name: 'Bild', mask: el.mask ?? 'none', radius: el.mask === 'rounded' ? 30 : 0, adjust: { ...DEFAULT_ADJUST }, crop };
      objs.push(img);
    } else {
      const common = { left: el.x * W, top: el.y * H, fill: el.fill, opacity: el.opacity ?? 1 };
      const o = el.type === 'circle'
        ? new Circle({ ...common, radius: Math.min(el.w * W, el.h * H) / 2 })
        : new Rect({ ...common, width: el.w * W, height: el.h * H, rx: (el.radius ?? 0) * unit, ry: (el.radius ?? 0) * unit });
      Object.assign(o, meta('shape', `Form ${++sCount}`));
      objs.push(o);
    }
  }
  return objs;
}

/** Wendet eine Beschreibung auf den Editor an (ersetzt den Inhalt). */
export async function applySpec(editor: Editor, spec: DesignSpec, imageSrc?: string) {
  const objs = await buildObjects(spec, editor.width, editor.height, imageSrc);
  const c = editor.canvas;
  c.discardActiveObject();
  editor.batch(() => {
    c.getObjects().slice().forEach((o) => c.remove(o));
    c.backgroundColor = spec.background;
    objs.forEach((o) => { o.setCoords(); c.add(o); });
  });
  // Masken nach dem Hinzufügen anwenden (braucht Editor-Logik)
  objs.forEach((o) => {
    if (o instanceof FabricImage && o.vsMeta && !o.vsMeta.isBackground && o.vsMeta.mask && o.vsMeta.mask !== 'none') editor.applyMask(o);
  });
  c.requestRenderAll();
  editor.commit();
}

/** Rendert eine Vorschau als Bild-Datenadresse. */
export async function renderSpecPreview(spec: DesignSpec, W: number, H: number, imageSrc?: string, maxSize = 260) {
  const objs = await buildObjects(spec, W, H, imageSrc);
  const z = Math.min(maxSize / W, maxSize / H);
  const el = document.createElement('canvas');
  const sc = new StaticCanvas(el, { width: Math.round(W * z), height: Math.round(H * z), backgroundColor: spec.background, renderOnAddRemove: false });
  sc.setZoom(z);
  objs.forEach((o) => {
    if (o instanceof FabricImage && o.vsMeta?.mask === 'circle') {
      o.clipPath = new Circle({ radius: Math.min(o.width, o.height) / 2, originX: 'center', originY: 'center', left: 0, top: 0 });
    } else if (o instanceof FabricImage && o.vsMeta?.mask === 'rounded') {
      const r = Math.min(o.width, o.height) * 0.15;
      o.clipPath = new Rect({ width: o.width, height: o.height, rx: r, ry: r, originX: 'center', originY: 'center', left: 0, top: 0 });
    }
    sc.add(o);
  });
  sc.renderAll();
  const url = sc.toDataURL({ format: 'png', multiplier: 1 });
  sc.dispose();
  return url;
}

// ---------- Vorgefertigte Text-Kombinationen ----------

export interface TextCombo {
  id: string;
  label: string;
  heading: { text: string; font: string; weight: number; size: number; spacing?: number; uppercase?: boolean; lineHeight?: number };
  sub: { text: string; font: string; weight: number; size: number; spacing?: number; uppercase?: boolean };
  gap: number;
}

export const TEXT_COMBOS: TextCombo[] = [
  { id: 'editorial', label: 'Editorial', heading: { text: 'Die Kunst des Weglassens', font: 'Playfair Display', weight: 700, size: 78, lineHeight: 1.05 }, sub: { text: 'Gedanken über gutes Design', font: 'Inter', weight: 400, size: 30, spacing: 40 }, gap: 26 },
  { id: 'modern', label: 'Modern', heading: { text: 'NEUE KOLLEKTION', font: 'Bebas Neue', weight: 400, size: 120, spacing: 60 }, sub: { text: 'Ab heute im Shop erhältlich', font: 'DM Sans', weight: 500, size: 32 }, gap: 12 },
  { id: 'freundlich', label: 'Freundlich', heading: { text: 'Hallo Sommer!', font: 'Poppins', weight: 800, size: 96 }, sub: { text: 'Lass uns zusammen etwas Schönes machen', font: 'Poppins', weight: 400, size: 30 }, gap: 18 },
  { id: 'elegant', label: 'Elegant', heading: { text: 'Anna & Jonas', font: 'Great Vibes', weight: 400, size: 120 }, sub: { text: '14. JUNI 2027 · BERLIN', font: 'Cormorant Garamond', weight: 600, size: 30, spacing: 220 }, gap: 10 },
  { id: 'tech', label: 'Technisch', heading: { text: 'Launch Day', font: 'Space Grotesk', weight: 700, size: 96 }, sub: { text: '// version 2.0 ist da', font: 'JetBrains Mono', weight: 400, size: 28 }, gap: 18 },
  { id: 'kraftvoll', label: 'Kraftvoll', heading: { text: 'MACH ES EINFACH', font: 'Anton', weight: 400, size: 110, spacing: 20 }, sub: { text: 'Jeder große Schritt beginnt klein.', font: 'Work Sans', weight: 500, size: 30 }, gap: 18 },
  { id: 'verspielt', label: 'Verspielt', heading: { text: 'Kreativ-Workshop', font: 'Shrikhand', weight: 400, size: 86 }, sub: { text: 'Jeden Samstag · für alle', font: 'Nunito', weight: 700, size: 30 }, gap: 18 },
  { id: 'klassisch', label: 'Klassisch', heading: { text: 'Jahresbericht', font: 'Fraunces', weight: 600, size: 90 }, sub: { text: 'Zahlen, Fakten und Ausblick', font: 'Lora', weight: 400, size: 32 }, gap: 18 },
];

export async function addTextCombo(editor: Editor, combo: TextCombo, color = '#111111') {
  const unit = Math.min(editor.width, editor.height) / 1000;
  const w = Math.min(editor.width, editor.height) * 0.8;
  await Promise.all([loadFont(combo.heading.font), loadFont(combo.sub.font)]);
  const h = new Textbox(combo.heading.uppercase ? combo.heading.text.toUpperCase() : combo.heading.text, {
    fontFamily: combo.heading.font, fontWeight: combo.heading.weight, fontSize: combo.heading.size * unit,
    charSpacing: combo.heading.spacing ?? 0, lineHeight: combo.heading.lineHeight ?? 1.1, fill: color, textAlign: 'center', width: w,
  });
  const s = new Textbox(combo.sub.text, {
    fontFamily: combo.sub.font, fontWeight: combo.sub.weight, fontSize: combo.sub.size * unit,
    charSpacing: combo.sub.spacing ?? 0, fill: color, textAlign: 'center', width: w, opacity: 0.8,
  });
  const total = h.height + combo.gap * unit + s.height;
  const top = editor.height / 2 - total / 2;
  h.set({ left: editor.width / 2 - w / 2, top });
  s.set({ left: editor.width / 2 - w / 2, top: top + h.height + combo.gap * unit });
  const id = () => crypto.randomUUID?.() ?? String(Math.random());
  h.vsId = id(); h.vsMeta = { kind: 'text', name: 'Überschrift', curve: 0, gradient: null };
  s.vsId = id(); s.vsMeta = { kind: 'text', name: 'Untertitel', curve: 0, gradient: null };
  editor.batch(() => { editor.canvas.add(h); editor.canvas.add(s); });
  h.setCoords(); s.setCoords();
  editor.select(h);
}

// ---------- Eingebaute Vorlagen ----------

export const BUILTIN_TEMPLATES: DesignSpec[] = [
  {
    name: 'Zitat', background: '#f4efe6',
    elements: [
      { type: 'text', text: '“', x: 0.1, y: 0.1, w: 0.3, size: 300, font: 'Playfair Display', weight: 700, color: '#c8553d' },
      { type: 'text', role: 'heading', text: 'Einfachheit ist die höchste Stufe der Vollendung.', x: 0.1, y: 0.33, w: 0.8, size: 74, font: 'Playfair Display', weight: 600, color: '#2b2118', lineHeight: 1.15 },
      { type: 'rect', x: 0.1, y: 0.72, w: 0.08, h: 0.006, fill: '#c8553d' },
      { type: 'text', role: 'body', text: 'Leonardo da Vinci', x: 0.1, y: 0.75, w: 0.8, size: 28, font: 'Inter', weight: 500, color: '#2b2118', spacing: 80, uppercase: true },
    ],
  },
  {
    name: 'Sale', background: '#111111',
    elements: [
      { type: 'circle', x: 0.45, y: -0.15, w: 0.8, h: 0.8, fill: '#ff5c39' },
      { type: 'text', role: 'label', text: 'Nur dieses Wochenende', x: 0.08, y: 0.1, w: 0.6, size: 28, font: 'Space Grotesk', weight: 500, color: '#ffffff', uppercase: true, spacing: 100 },
      { type: 'text', role: 'heading', text: '-30%', x: 0.06, y: 0.42, w: 0.9, size: 330, font: 'Anton', color: '#ffffff' },
      { type: 'text', role: 'body', text: 'auf alles · Code: SOMMER30', x: 0.08, y: 0.82, w: 0.84, size: 36, font: 'Space Grotesk', weight: 500, color: '#ffffff' },
    ],
  },
  {
    name: 'Event-Poster', background: '#1d2b53',
    elements: [
      { type: 'circle', x: 0.18, y: 0.12, w: 0.64, h: 0.64, fill: '#ffcc4d' },
      { type: 'text', role: 'label', text: 'Live · Open Air', x: 0.1, y: 0.08, w: 0.8, size: 26, font: 'DM Sans', weight: 700, color: '#ffffff', align: 'center', spacing: 200, uppercase: true },
      { type: 'text', role: 'heading', text: 'Nachtmarkt', x: 0.05, y: 0.62, w: 0.9, size: 122, font: 'Syne', weight: 800, color: '#ffffff', align: 'center' },
      { type: 'text', role: 'body', text: 'Freitag, 18 Uhr · Alter Hafen', x: 0.1, y: 0.83, w: 0.8, size: 34, font: 'DM Sans', weight: 500, color: '#ffcc4d', align: 'center' },
    ],
  },
  {
    name: 'Minimal', background: '#ffffff',
    elements: [
      { type: 'text', role: 'heading', text: 'Weniger,\naber besser.', x: 0.1, y: 0.36, w: 0.8, size: 110, font: 'Inter', weight: 800, color: '#111111', lineHeight: 1.0, spacing: -30 },
      { type: 'text', role: 'body', text: 'visualize.studio', x: 0.1, y: 0.86, w: 0.8, size: 26, font: 'Inter', weight: 500, color: '#5b5bf6' },
    ],
  },
  {
    name: 'Ankündigung', background: '#e8f0ea',
    elements: [
      { type: 'rect', x: 0.08, y: 0.08, w: 0.84, h: 0.84, fill: '#ffffff', radius: 40 },
      { type: 'text', role: 'label', text: 'Neu', x: 0.14, y: 0.15, w: 0.2, size: 28, font: 'Outfit', weight: 600, color: '#ffffff', background: '#2f6f4f', align: 'center' },
      { type: 'text', role: 'heading', text: 'Wir haben eröffnet!', x: 0.14, y: 0.42, w: 0.72, size: 100, font: 'Outfit', weight: 700, color: '#173d2a', lineHeight: 1.0 },
      { type: 'text', role: 'body', text: 'Komm vorbei und probier unseren neuen Kaffee. Wir freuen uns auf dich.', x: 0.14, y: 0.72, w: 0.66, size: 32, font: 'Outfit', weight: 400, color: '#3d5a4a', lineHeight: 1.35 },
    ],
  },
  {
    name: 'Moodboard', background: '#efe9e1',
    elements: [
      { type: 'image', x: 0.06, y: 0.06, w: 0.42, h: 0.56 },
      { type: 'rect', x: 0.52, y: 0.06, w: 0.42, h: 0.27, fill: '#c9a98a', radius: 0 },
      { type: 'rect', x: 0.52, y: 0.35, w: 0.42, h: 0.27, fill: '#7d8b74', radius: 0 },
      { type: 'text', role: 'heading', text: 'Herbst / Erde', x: 0.06, y: 0.68, w: 0.88, size: 90, font: 'Instrument Serif', color: '#3a2e25' },
      { type: 'text', role: 'body', text: 'Warme Töne · Leinen · Ton · Morgenlicht', x: 0.06, y: 0.82, w: 0.88, size: 28, font: 'Inter', weight: 500, color: '#6b5a4c', spacing: 40 },
    ],
  },
  {
    name: 'Präsentation', background: '#0f0f14',
    elements: [
      { type: 'rect', x: 0.06, y: 0.1, w: 0.012, h: 0.2, fill: '#5b5bf6' },
      { type: 'text', role: 'label', text: 'Kapitel 01', x: 0.09, y: 0.1, w: 0.5, size: 28, font: 'Inter', weight: 600, color: '#8f8ff9', uppercase: true, spacing: 150 },
      { type: 'text', role: 'heading', text: 'Unsere Vision für 2027', x: 0.09, y: 0.16, w: 0.8, size: 110, font: 'Sora', weight: 700, color: '#ffffff', lineHeight: 1.05 },
      { type: 'text', role: 'body', text: 'Drei Ziele, ein Team – und warum jetzt der richtige Moment ist.', x: 0.09, y: 0.7, w: 0.6, size: 36, font: 'Inter', weight: 400, color: '#b4b4c3', lineHeight: 1.4 },
    ],
  },
];
