import {
  ActiveSelection, Canvas, cache, Circle, FabricImage, FabricObject, Gradient, Line, Path, Polygon, Rect,
  Point, Shadow, Textbox, Triangle, filters, loadSVGFromString, util,
} from 'fabric';
import { setupSnapping } from './snapping';
import { loadFont } from './fonts';

// ---------- Typen für eigene Zusatzdaten an Objekten ----------

export type MaskType = 'none' | 'rounded' | 'circle' | 'blob' | 'arch' | 'hexagon';

export interface ImageAdjust {
  brightness: number; // -100 … 100
  contrast: number;   // -100 … 100
  saturation: number; // -100 … 100
  blur: number;       // 0 … 100
  grayscale: boolean;
  duotone: { dark: string; light: string } | null;
}

export interface VsMeta {
  kind: 'text' | 'image' | 'shape' | 'icon' | 'overlay' | 'line';
  name: string;
  locked?: boolean;
  // Text
  curve?: number;
  gradient?: { from: string; to: string; angle: number } | null;
  // Bild
  mask?: MaskType;
  radius?: number;
  crop?: { l: number; t: number; r: number; b: number };
  adjust?: ImageAdjust;
  isBackground?: boolean;
}

declare module 'fabric' {
  interface FabricObject {
    vsId?: string;
    vsMeta?: VsMeta;
  }
}

FabricObject.customProperties = [
  'vsId', 'vsMeta', 'lockMovementX', 'lockMovementY', 'lockScalingX', 'lockScalingY', 'lockRotation', 'hasControls',
];

// Einheitliches, ruhiges Aussehen der Auswahl-Griffe
const ACCENT = '#5b5bf6';
Object.assign(FabricObject.ownDefaults, {
  borderColor: ACCENT,
  cornerColor: '#ffffff',
  cornerStrokeColor: ACCENT,
  cornerStyle: 'circle',
  cornerSize: 11,
  transparentCorners: false,
  borderScaleFactor: 1.5,
  padding: 0,
  snapAngle: 45,
  snapThreshold: 4,
});

export const DEFAULT_ADJUST: ImageAdjust = { brightness: 0, contrast: 0, saturation: 0, blur: 0, grayscale: false, duotone: null };

export interface ProjectData {
  version: 1;
  name: string;
  width: number;
  height: number;
  canvas: Record<string, unknown>;
}

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2));

/** Teile eines Symbols (Gruppe oder einzelner Pfad). */
export function iconParts(o: FabricObject): FabricObject[] {
  const g = o as unknown as { getObjects?: () => FabricObject[] };
  return typeof g.getObjects === 'function' ? g.getObjects() : [o];
}

/** Färbt ein Symbol oder eine Linie ein (Kontur und ggf. Füllung). */
export function tintStroked(o: FabricObject, color: string) {
  iconParts(o).forEach((p) => p.set({ stroke: p.stroke ? color : p.stroke, fill: p.fill && p.fill !== 'none' && p.fill !== '' ? color : '' }));
  o.dirty = true;
}

export function metaOf(o: FabricObject | undefined): VsMeta | undefined {
  return o?.vsMeta;
}

export class Editor {
  canvas: Canvas;
  width = 1080;
  height = 1080;
  zoom = 0.5;
  name = 'Unbenanntes Design';
  projectId: string = uid();
  showGrid = false;
  snapEnabled = true;
  gridSize = 40;
  version = 0;

  private listeners = new Set<() => void>();
  private history: string[] = [];
  private historyIndex = -1;
  private restoring = false;
  private batching = 0;
  private commitTimer: number | undefined;
  private clipboard: FabricObject | null = null;
  /** Bild-Datenadressen werden in der Historie durch kurze Schlüssel ersetzt (spart Speicher). */
  private assets = new Map<string, string>();
  private assetKeys = new Map<string, string>();
  onChange?: () => void;
  /** Wird von der Arbeitsfläche gesetzt: Zoom so wählen, dass alles sichtbar ist. */
  requestFit?: () => void;
  /** true = Zoom folgt automatisch der Fenstergröße */
  autoFit = true;

  constructor(el: HTMLCanvasElement) {
    this.canvas = new Canvas(el, {
      width: this.width * this.zoom,
      height: this.height * this.zoom,
      backgroundColor: '#ffffff',
      preserveObjectStacking: true,
      stopContextMenu: true,
      fireRightClick: false,
      selectionColor: 'rgba(91,91,246,0.08)',
      selectionBorderColor: ACCENT,
      selectionLineWidth: 1,
    });
    this.canvas.setZoom(this.zoom);

    const c = this.canvas;
    const record = () => { if (!this.restoring && !this.batching) this.commit(); };
    c.on('object:added', record);
    c.on('object:removed', record);
    c.on('object:modified', record);
    c.on('selection:created', () => this.emit());
    c.on('selection:updated', () => this.emit());
    c.on('selection:cleared', () => this.emit());
    c.on('object:scaling', () => this.emit());
    c.on('object:rotating', () => this.emit());
    c.on('text:changed', () => this.emit());
    setupSnapping(this);
    this.commit();
  }

  // ---------- Benachrichtigungen ----------

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  }

  emit() {
    this.version++;
    this.listeners.forEach((fn) => fn());
  }

  dispose() {
    this.canvas.dispose();
  }

  // ---------- Format & Zoom ----------

  setFormat(width: number, height: number, record = true) {
    const sx = width / this.width;
    const sy = height / this.height;
    // Hintergrund und Overlay an das neue Format anpassen, andere Objekte proportional verschieben
    this.canvas.getObjects().forEach((o) => {
      const m = o.vsMeta;
      if (m?.isBackground || m?.kind === 'overlay') {
        if (m.kind === 'overlay') o.set({ width, height, left: 0, top: 0, scaleX: 1, scaleY: 1, originX: 'left', originY: 'top' });
        else this.coverObject(o, width, height);
      } else {
        const center = o.getCenterPoint();
        o.setPositionByOrigin(new Point(center.x * sx, center.y * sy), 'center', 'center');
      }
      o.setCoords();
    });
    this.width = width;
    this.height = height;
    this.applyZoom();
    this.requestFit?.();
    if (record) this.commit();
    this.emit();
  }

  setZoom(z: number) {
    this.zoom = Math.max(0.05, Math.min(4, z));
    this.applyZoom();
    this.emit();
  }

  zoomToFit(availW: number, availH: number) {
    const z = Math.min((availW - 80) / this.width, (availH - 80) / this.height);
    this.zoom = Math.max(0.05, Math.min(1.5, z));
    this.applyZoom();
    this.emit();
  }

  private applyZoom() {
    this.canvas.setDimensions({ width: Math.round(this.width * this.zoom), height: Math.round(this.height * this.zoom) });
    this.canvas.setZoom(this.zoom);
    this.canvas.requestRenderAll();
  }

  // ---------- Historie ----------

  private pack(json: Record<string, unknown>) {
    const walk = (objs: Record<string, unknown>[] | undefined) => objs?.forEach((o) => {
      if (typeof o.src === 'string' && o.src.startsWith('data:')) {
        let key = this.assetKeys.get(o.src);
        if (!key) {
          key = `asset:${this.assets.size}`;
          this.assets.set(key, o.src);
          this.assetKeys.set(o.src, key);
        }
        o.src = key;
      }
      walk(o.objects as Record<string, unknown>[] | undefined);
    });
    walk(json.objects as Record<string, unknown>[]);
    return json;
  }

  private unpack(json: Record<string, unknown>) {
    const walk = (objs: Record<string, unknown>[] | undefined) => objs?.forEach((o) => {
      if (typeof o.src === 'string' && o.src.startsWith('asset:')) o.src = this.assets.get(o.src) ?? '';
      walk(o.objects as Record<string, unknown>[] | undefined);
    });
    walk(json.objects as Record<string, unknown>[]);
    return json;
  }

  private snapshot() {
    return JSON.stringify({ w: this.width, h: this.height, c: this.pack(this.canvas.toObject()) });
  }

  commit() {
    window.clearTimeout(this.commitTimer);
    const snap = this.snapshot();
    if (this.history[this.historyIndex] === snap) return;
    this.history = this.history.slice(0, this.historyIndex + 1);
    this.history.push(snap);
    if (this.history.length > 80) this.history.shift();
    this.historyIndex = this.history.length - 1;
    this.emit();
    this.onChange?.();
  }

  /** Für Regler: speichert erst, wenn eine kurze Pause eintritt. */
  scheduleCommit() {
    window.clearTimeout(this.commitTimer);
    this.commitTimer = window.setTimeout(() => this.commit(), 350);
  }

  get canUndo() { return this.historyIndex > 0; }
  get canRedo() { return this.historyIndex < this.history.length - 1; }

  async undo() {
    if (!this.canUndo) return;
    this.historyIndex--;
    await this.restore(this.history[this.historyIndex]);
  }

  async redo() {
    if (!this.canRedo) return;
    this.historyIndex++;
    await this.restore(this.history[this.historyIndex]);
  }

  private async restore(snap: string) {
    const data = JSON.parse(snap);
    this.restoring = true;
    const activeId = this.canvas.getActiveObject()?.vsId;
    try {
      this.width = data.w;
      this.height = data.h;
      const json = this.unpack(data.c);
      await this.preloadFonts(json);
      await this.canvas.loadFromJSON(json);
      await this.ensureFonts();
      this.applyZoom();
      const again = this.canvas.getObjects().find((o) => o.vsId && o.vsId === activeId);
      if (again && again.selectable) this.canvas.setActiveObject(again);
    } finally {
      this.restoring = false;
    }
    this.canvas.requestRenderAll();
    this.emit();
    this.onChange?.();
  }

  /** Lädt alle im Design benutzten Schriften und misst Texte neu. */
  async ensureFonts() {
    const texts = this.canvas.getObjects().filter((o): o is Textbox => o instanceof Textbox);
    const families = Array.from(new Set(texts.map((t) => t.fontFamily as string)));
    await Promise.all(families.map(loadFont));
    // Buchstabenbreiten, die mit einer Ersatzschrift gemessen wurden, verwerfen
    families.forEach((f) => cache.clearFontCache(f));
    texts.forEach((t) => { t.initDimensions(); t.setCoords(); t.dirty = true; });
    this.canvas.requestRenderAll();
  }

  /** Lädt die Schriften eines gespeicherten Designs, bevor es aufgebaut wird. */
  private async preloadFonts(json: Record<string, unknown>) {
    const families = new Set<string>();
    const walk = (objs: Record<string, unknown>[] | undefined) => objs?.forEach((o) => {
      if (typeof o.fontFamily === 'string') families.add(o.fontFamily);
      walk(o.objects as Record<string, unknown>[] | undefined);
    });
    walk(json.objects as Record<string, unknown>[]);
    await Promise.all(Array.from(families).map(loadFont));
    families.forEach((f) => cache.clearFontCache(f));
  }

  batch(fn: () => void) {
    this.batching++;
    try { fn(); } finally { this.batching--; }
    this.commit();
  }

  // ---------- Speichern & Laden ----------

  serialize(): ProjectData {
    return { version: 1, name: this.name, width: this.width, height: this.height, canvas: this.canvas.toObject() };
  }

  async load(data: ProjectData, keepId?: string) {
    this.restoring = true;
    try {
      this.name = data.name;
      this.width = data.width;
      this.height = data.height;
      if (keepId) this.projectId = keepId;
      await this.preloadFonts(data.canvas);
      await this.canvas.loadFromJSON(data.canvas);
      await this.ensureFonts();
      this.applyZoom();
    } finally {
      this.restoring = false;
    }
    this.history = [];
    this.historyIndex = -1;
    this.commit();
  }

  async newDesign(width: number, height: number) {
    this.restoring = true;
    this.canvas.clear();
    this.canvas.backgroundColor = '#ffffff';
    this.restoring = false;
    this.projectId = uid();
    this.name = 'Unbenanntes Design';
    this.width = width;
    this.height = height;
    this.applyZoom();
    this.history = [];
    this.historyIndex = -1;
    this.commit();
  }

  /** Renderfunktion in Originalgröße (für Export & Vorschaubild). */
  withNaturalSize<T>(fn: () => T): T {
    const active = this.canvas.getActiveObject();
    this.canvas.discardActiveObject();
    const z = this.zoom;
    this.zoom = 1;
    this.applyZoom();
    this.canvas.renderAll();
    try {
      return fn();
    } finally {
      this.zoom = z;
      this.applyZoom();
      if (active) this.canvas.setActiveObject(active);
      this.canvas.requestRenderAll();
    }
  }

  thumbnail(maxSize = 360) {
    const m = Math.min(maxSize / this.width, maxSize / this.height) / this.zoom;
    return this.canvas.toDataURL({ format: 'jpeg', quality: 0.8, multiplier: m });
  }

  // ---------- Auswahl ----------

  get active(): FabricObject | undefined {
    return this.canvas.getActiveObject() ?? undefined;
  }

  get activeObjects(): FabricObject[] {
    return this.canvas.getActiveObjects();
  }

  select(o: FabricObject) {
    this.canvas.setActiveObject(o);
    this.canvas.requestRenderAll();
    this.emit();
  }

  // ---------- Hinzufügen ----------

  private place(o: FabricObject, meta: VsMeta, opts: { center?: boolean; select?: boolean } = {}) {
    o.vsId = uid();
    o.vsMeta = meta;
    if (opts.center !== false) {
      o.setPositionByOrigin(new Point(this.width / 2, this.height / 2), 'center', 'center');
    }
    o.setCoords();
    this.canvas.add(o);
    if (opts.select !== false) this.canvas.setActiveObject(o);
    this.canvas.requestRenderAll();
    return o;
  }

  private nameFor(kind: string) {
    const n = this.canvas.getObjects().filter((o) => o.vsMeta?.kind === kind).length + 1;
    const labels: Record<string, string> = { text: 'Text', image: 'Bild', shape: 'Form', icon: 'Symbol', line: 'Linie' };
    return `${labels[kind] ?? 'Element'} ${n}`;
  }

  async addText(opts: Partial<Textbox> & { text?: string } = {}, placement: { center?: boolean; select?: boolean } = {}) {
    const family = (opts.fontFamily as string) || 'Inter';
    await loadFont(family);
    const base = Math.min(this.width, this.height);
    const t = new Textbox(opts.text ?? 'Dein Text', {
      fontFamily: family,
      fontSize: Math.round(base * 0.07),
      fontWeight: 600,
      fill: '#111111',
      textAlign: 'center',
      width: base * 0.7,
      lineHeight: 1.15,
      splitByGrapheme: false,
      ...opts,
    });
    return this.place(t, { kind: 'text', name: this.nameFor('text'), curve: 0, gradient: null }, placement);
  }

  async addImage(src: string, opts: { asBackground?: boolean; select?: boolean } = {}) {
    const img = await FabricImage.fromURL(src, { crossOrigin: 'anonymous' });
    const maxW = this.width * 0.6, maxH = this.height * 0.6;
    const s = Math.min(maxW / img.width, maxH / img.height, 1);
    img.set({ scaleX: s, scaleY: s });
    this.place(img, { kind: 'image', name: this.nameFor('image'), mask: 'none', radius: 0, adjust: { ...DEFAULT_ADJUST }, crop: { l: 0, t: 0, r: 0, b: 0 } }, { select: opts.select });
    if (opts.asBackground) this.setAsBackground(img);
    return img;
  }

  addShape(type: 'rect' | 'rounded' | 'circle' | 'triangle' | 'star' | 'line' | 'arrow' | 'blob' | 'hexagon', color = ACCENT) {
    const base = Math.min(this.width, this.height) * 0.3;
    let o: FabricObject;
    switch (type) {
      case 'rect': o = new Rect({ width: base, height: base, fill: color }); break;
      case 'rounded': o = new Rect({ width: base, height: base, rx: base * 0.18, ry: base * 0.18, fill: color }); break;
      case 'circle': o = new Circle({ radius: base / 2, fill: color }); break;
      case 'triangle': o = new Triangle({ width: base, height: base * 0.9, fill: color }); break;
      case 'star': o = new Polygon(starPoints(base / 2, base / 4.4, 5), { fill: color }); break;
      case 'hexagon': o = new Polygon(polygonPoints(base / 2, 6), { fill: color }); break;
      case 'blob': o = new Path(BLOB_PATH, { fill: color }); o.scaleToWidth(base); break;
      case 'line':
        o = new Line([0, 0, base * 1.4, 0], { stroke: '#111111', strokeWidth: Math.max(4, base * 0.02), strokeLineCap: 'round' });
        return this.place(o, { kind: 'line', name: this.nameFor('line') });
      case 'arrow':
        o = new Path(`M 0 0 L ${base * 1.2} 0 M ${base * 1.2 - base * 0.22} ${-base * 0.18} L ${base * 1.2} 0 L ${base * 1.2 - base * 0.22} ${base * 0.18}`, {
          fill: '', stroke: '#111111', strokeWidth: Math.max(4, base * 0.02), strokeLineCap: 'round', strokeLineJoin: 'round',
        });
        return this.place(o, { kind: 'line', name: this.nameFor('line') });
    }
    return this.place(o, { kind: 'shape', name: this.nameFor('shape') });
  }

  async addIcon(svg: string, label: string, color = '#111111') {
    const { objects } = await loadSVGFromString(svg);
    const parts = objects.filter((x): x is FabricObject => !!x);
    parts.forEach((p) => p.set({ stroke: color, fill: p.fill && p.fill !== 'none' ? color : '' }));
    const group = util.groupSVGElements(parts, {});
    group.scaleToWidth(Math.min(this.width, this.height) * 0.18);
    return this.place(group, { kind: 'icon', name: label });
  }

  // ---------- Bearbeiten ----------

  /** Setzt Eigenschaften, rendert neu und speichert verzögert in der Historie. */
  update(o: FabricObject | undefined, props: Record<string, unknown>, immediate = false) {
    if (!o) return;
    if (typeof props.fontFamily === 'string') cache.clearFontCache(props.fontFamily);
    o.set(props);
    if (o instanceof Textbox) { o.initDimensions(); }
    o.setCoords();
    this.canvas.requestRenderAll();
    if (immediate) this.commit(); else this.scheduleCommit();
    this.emit();
  }

  updateMeta(o: FabricObject | undefined, patch: Partial<VsMeta>) {
    if (!o?.vsMeta) return;
    o.vsMeta = { ...o.vsMeta, ...patch };
  }

  setBackground(color: string) {
    this.canvas.backgroundColor = color;
    this.canvas.requestRenderAll();
    this.scheduleCommit();
    this.emit();
  }

  get background(): string {
    return typeof this.canvas.backgroundColor === 'string' ? this.canvas.backgroundColor : '#ffffff';
  }

  deleteSelection() {
    const objs = this.activeObjects;
    if (!objs.length) return;
    this.canvas.discardActiveObject();
    this.batch(() => objs.forEach((o) => this.canvas.remove(o)));
    this.canvas.requestRenderAll();
  }

  async duplicate() {
    const a = this.active;
    if (!a) return;
    const clone = await a.clone();
    this.paste(clone);
  }

  async copy() {
    const a = this.active;
    if (a) this.clipboard = await a.clone();
  }

  async pasteClipboard() {
    if (!this.clipboard) return;
    const clone = await this.clipboard.clone();
    this.paste(clone);
    this.clipboard.set({ left: (this.clipboard.left ?? 0) + 20, top: (this.clipboard.top ?? 0) + 20 });
  }

  private paste(clone: FabricObject) {
    const offset = Math.round(Math.min(this.width, this.height) * 0.02);
    this.canvas.discardActiveObject();
    clone.set({ left: (clone.left ?? 0) + offset, top: (clone.top ?? 0) + offset, evented: true });
    this.batch(() => {
      if (clone instanceof ActiveSelection) {
        clone.canvas = this.canvas;
        clone.forEachObject((o) => { o.vsId = uid(); this.canvas.add(o); });
        clone.setCoords();
      } else {
        clone.vsId = uid();
        if (clone.vsMeta) clone.vsMeta = { ...clone.vsMeta, name: clone.vsMeta.name + ' Kopie', isBackground: false };
        this.canvas.add(clone);
      }
    });
    this.canvas.setActiveObject(clone);
    this.canvas.requestRenderAll();
  }

  arrange(dir: 'front' | 'forward' | 'backward' | 'back') {
    const o = this.active;
    if (!o) return;
    const c = this.canvas;
    if (dir === 'front') c.bringObjectToFront(o);
    if (dir === 'forward') c.bringObjectForward(o);
    if (dir === 'backward') c.sendObjectBackwards(o);
    if (dir === 'back') c.sendObjectToBack(o);
    c.requestRenderAll();
    this.commit();
  }

  moveLayer(o: FabricObject, toIndex: number) {
    this.canvas.moveObjectTo(o, toIndex);
    this.canvas.requestRenderAll();
    this.commit();
  }

  align(where: 'left' | 'hcenter' | 'right' | 'top' | 'vcenter' | 'bottom') {
    const o = this.active;
    if (!o) return;
    const r = o.getBoundingRect();
    let dx = 0, dy = 0;
    if (where === 'left') dx = -r.left;
    if (where === 'hcenter') dx = this.width / 2 - (r.left + r.width / 2);
    if (where === 'right') dx = this.width - (r.left + r.width);
    if (where === 'top') dy = -r.top;
    if (where === 'vcenter') dy = this.height / 2 - (r.top + r.height / 2);
    if (where === 'bottom') dy = this.height - (r.top + r.height);
    o.set({ left: (o.left ?? 0) + dx, top: (o.top ?? 0) + dy });
    o.setCoords();
    this.canvas.requestRenderAll();
    this.commit();
    this.emit();
  }

  toggleLock(o: FabricObject | undefined = this.active) {
    if (!o) return;
    const locked = !o.vsMeta?.locked;
    o.set({ lockMovementX: locked, lockMovementY: locked, lockScalingX: locked, lockScalingY: locked, lockRotation: locked, hasControls: !locked });
    this.updateMeta(o, { locked });
    this.canvas.requestRenderAll();
    this.commit();
    this.emit();
  }

  toggleVisible(o: FabricObject) {
    o.visible = !o.visible;
    if (!o.visible && this.active === o) this.canvas.discardActiveObject();
    this.canvas.requestRenderAll();
    this.commit();
    this.emit();
  }

  nudge(dx: number, dy: number) {
    const o = this.active;
    if (!o || o.lockMovementX) return;
    o.set({ left: (o.left ?? 0) + dx, top: (o.top ?? 0) + dy });
    o.setCoords();
    this.canvas.requestRenderAll();
    this.scheduleCommit();
    this.emit();
  }

  // ---------- Text-Effekte ----------

  setTextGradient(t: Textbox, g: VsMeta['gradient']) {
    this.updateMeta(t, { gradient: g });
    if (!g) {
      this.update(t, { fill: typeof t.fill === 'string' ? t.fill : '#111111' });
      return;
    }
    const rad = (g.angle * Math.PI) / 180;
    const cos = Math.cos(rad) / 2, sin = Math.sin(rad) / 2;
    this.update(t, {
      fill: new Gradient({
        type: 'linear',
        gradientUnits: 'percentage',
        coords: { x1: 0.5 - cos, y1: 0.5 - sin, x2: 0.5 + cos, y2: 0.5 + sin },
        colorStops: [{ offset: 0, color: g.from }, { offset: 1, color: g.to }],
      }),
    });
  }

  /** Text auf einen Bogen setzen. curve: -100 (nach unten) … 100 (nach oben). */
  setTextCurve(t: Textbox, curve: number) {
    this.updateMeta(t, { curve });
    if (!curve) {
      this.update(t, { path: undefined });
      return;
    }
    const w = Math.max(t.width ?? 200, (t.fontSize ?? 40) * 3) * 1.15;
    const bend = (curve / 100) * w * 0.55;
    const path = new Path(`M 0 0 Q ${w / 2} ${-bend * 2} ${w} 0`, { visible: false });
    this.update(t, { path, textAlign: 'center', pathAlign: 'center' });
  }

  setShadow(o: FabricObject, s: { color: string; blur: number; offsetX: number; offsetY: number } | null) {
    this.update(o, { shadow: s ? new Shadow(s) : null });
  }

  // ---------- Bild-Werkzeuge ----------

  applyImageAdjust(img: FabricImage, adjust: ImageAdjust) {
    this.updateMeta(img, { adjust });
    const list: InstanceType<typeof filters.BaseFilter<string>>[] = [];
    if (adjust.brightness) list.push(new filters.Brightness({ brightness: adjust.brightness / 200 }));
    if (adjust.contrast) list.push(new filters.Contrast({ contrast: adjust.contrast / 100 }));
    if (adjust.saturation) list.push(new filters.Saturation({ saturation: adjust.saturation / 100 }));
    if (adjust.grayscale && !adjust.duotone) list.push(new filters.Grayscale());
    if (adjust.duotone) list.push(duotoneFilter(adjust.duotone.dark, adjust.duotone.light));
    if (adjust.blur) list.push(new filters.Blur({ blur: adjust.blur / 200 }));
    img.filters = list;
    img.applyFilters();
    this.canvas.requestRenderAll();
    this.scheduleCommit();
    this.emit();
  }

  /** Zuschneiden: Anteile (0 … 0,45), die an jeder Seite abgeschnitten werden. */
  setCrop(img: FabricImage, crop: { l: number; t: number; r: number; b: number }) {
    const el = img.getElement() as HTMLImageElement;
    const nw = el.naturalWidth || el.width, nh = el.naturalHeight || el.height;
    const center = img.getCenterPoint();
    this.updateMeta(img, { crop });
    img.set({
      cropX: crop.l * nw,
      cropY: crop.t * nh,
      width: Math.max(10, nw * (1 - crop.l - crop.r)),
      height: Math.max(10, nh * (1 - crop.t - crop.b)),
    });
    img.setPositionByOrigin(center, 'center', 'center');
    this.applyMask(img);
  }

  applyMask(img: FabricImage, mask?: MaskType, radius?: number) {
    const m = img.vsMeta!;
    const type = mask ?? m.mask ?? 'none';
    const r = radius ?? m.radius ?? 0;
    this.updateMeta(img, { mask: type, radius: r });
    const w = img.width, h = img.height;
    const common = { originX: 'center' as const, originY: 'center' as const, left: 0, top: 0 };
    let clip: FabricObject | undefined;
    if (type === 'rounded') {
      const rr = (Math.min(w, h) / 2) * (r / 100);
      clip = new Rect({ ...common, width: w, height: h, rx: rr, ry: rr });
    } else if (type === 'circle') {
      clip = new Circle({ ...common, radius: Math.min(w, h) / 2 });
    } else if (type === 'blob') {
      clip = new Path(BLOB_PATH, common);
      clip.set({ scaleX: w / clip.width, scaleY: h / clip.height });
    } else if (type === 'arch') {
      const k = Math.min(w / 2, h);
      clip = new Path(`M 0 ${h} L 0 ${k} A ${w / 2} ${k} 0 0 1 ${w} ${k} L ${w} ${h} Z`, common);
    } else if (type === 'hexagon') {
      clip = new Polygon(polygonPoints(Math.min(w, h) / 2, 6), common);
      clip.set({ scaleX: w / clip.width, scaleY: h / clip.height });
    }
    img.clipPath = clip;
    img.dirty = true;
    img.setCoords();
    this.canvas.requestRenderAll();
    this.scheduleCommit();
    this.emit();
  }

  flip(o: FabricObject, axis: 'x' | 'y') {
    if (axis === 'x') o.set({ flipX: !o.flipX });
    else o.set({ flipY: !o.flipY });
    this.canvas.requestRenderAll();
    this.commit();
    this.emit();
  }

  private coverObject(o: FabricObject, W = this.width, H = this.height) {
    const s = Math.max(W / o.width, H / o.height);
    o.set({ scaleX: s, scaleY: s, angle: 0 });
    o.setPositionByOrigin(new Point(W / 2, H / 2), 'center', 'center');
    o.setCoords();
  }

  /** Bild als Hintergrund: füllt die Fläche, liegt ganz hinten und ist gesperrt. */
  setAsBackground(img: FabricImage) {
    this.batch(() => {
      // bisherigen Hintergrund lösen
      this.canvas.getObjects().forEach((o) => {
        if (o !== img && o.vsMeta?.isBackground) {
          this.updateMeta(o, { isBackground: false });
          o.set({ lockMovementX: false, lockMovementY: false, lockScalingX: false, lockScalingY: false, lockRotation: false, hasControls: true });
        }
      });
      img.clipPath = undefined;
      this.updateMeta(img, { isBackground: true, mask: 'none', locked: true, name: 'Hintergrundbild' });
      this.coverObject(img);
      img.set({ lockMovementX: true, lockMovementY: true, lockScalingX: true, lockScalingY: true, lockRotation: true, hasControls: false });
      this.canvas.sendObjectToBack(img);
      const overlay = this.overlay;
      if (overlay) this.canvas.moveObjectTo(overlay, 1);
    });
    this.canvas.requestRenderAll();
    this.emit();
  }

  get overlay(): FabricObject | undefined {
    return this.canvas.getObjects().find((o) => o.vsMeta?.kind === 'overlay');
  }

  /** Farbfläche über dem Hintergrundbild für bessere Lesbarkeit. */
  setOverlay(color: string | null, opacity = 0.35) {
    let ov = this.overlay;
    if (!color) {
      if (ov) this.canvas.remove(ov);
      this.emit();
      return;
    }
    if (!ov) {
      ov = new Rect({
        left: 0, top: 0, width: this.width, height: this.height, fill: color, opacity,
        selectable: false, evented: false, originX: 'left', originY: 'top',
      });
      ov.vsId = uid();
      ov.vsMeta = { kind: 'overlay', name: 'Farb-Overlay', locked: true };
      this.batching++;
      this.canvas.add(ov);
      const bgIndex = this.canvas.getObjects().findIndex((o) => o.vsMeta?.isBackground);
      this.canvas.moveObjectTo(ov, bgIndex + 1);
      this.batching--;
      this.commit();
    } else {
      ov.set({ fill: color, opacity });
      this.scheduleCommit();
    }
    this.canvas.requestRenderAll();
    this.emit();
  }

  async replaceImageSource(img: FabricImage, src: string) {
    const oldW = img.width * (img.scaleX ?? 1);
    const center = img.getCenterPoint();
    await img.setSrc(src, { crossOrigin: 'anonymous' });
    const s = oldW / img.width;
    img.set({ scaleX: s, scaleY: s, cropX: 0, cropY: 0 });
    this.updateMeta(img, { crop: { l: 0, t: 0, r: 0, b: 0 } });
    img.setPositionByOrigin(center, 'center', 'center');
    img.applyFilters();
    this.applyMask(img);
    this.commit();
  }

  /** Farbe der Fläche unter einem Objekt (für die Kontrastprüfung). */
  sampleBehind(o: FabricObject): string {
    const r = o.getBoundingRect();
    const wasVisible = o.visible;
    o.visible = false;
    let hex = this.background;
    try {
      const z = this.zoom;
      const el = this.canvas.toCanvasElement(1, {
        left: Math.max(0, r.left * z), top: Math.max(0, r.top * z),
        width: Math.max(1, Math.min(r.width, this.width - Math.max(0, r.left)) * z),
        height: Math.max(1, Math.min(r.height, this.height - Math.max(0, r.top)) * z),
      });
      const ctx = el.getContext('2d')!;
      const d = ctx.getImageData(0, 0, el.width, el.height).data;
      let rr = 0, g = 0, b = 0, n = 0;
      const step = Math.max(4, Math.floor(d.length / 4 / 4000) * 4);
      for (let i = 0; i < d.length; i += step) { rr += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
      if (n) hex = '#' + [rr, g, b].map((v) => Math.round(v / n).toString(16).padStart(2, '0')).join('');
    } catch { /* fremde Bilder ohne CORS – Hintergrundfarbe verwenden */ }
    o.visible = wasVisible;
    this.canvas.requestRenderAll();
    return hex;
  }
}

// ---------- Formen-Hilfen ----------

export const BLOB_PATH =
  'M 152 18 C 214 6 286 44 300 110 C 314 176 288 232 236 272 C 184 312 112 316 64 280 C 16 244 -8 182 8 124 C 24 66 90 30 152 18 Z';

function starPoints(outer: number, inner: number, n: number) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI / n) * i - Math.PI / 2;
    pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  return pts;
}

function polygonPoints(r: number, n: number) {
  return Array.from({ length: n }, (_, i) => {
    const a = ((Math.PI * 2) / n) * i - Math.PI / 2;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r };
  });
}

/** Duotone: Helligkeit des Bildes wird auf zwei Farben abgebildet. */
function duotoneFilter(dark: string, light: string) {
  const h = (s: string) => [1, 3, 5].map((i) => parseInt(s.replace('#', '').padEnd(6, '0').slice(i - 1, i + 1), 16) / 255);
  const d = h(dark), l = h(light);
  const row = (c: number) => {
    const k = l[c] - d[c];
    return [0.299 * k, 0.587 * k, 0.114 * k, 0, d[c]];
  };
  return new filters.ColorMatrix({ matrix: [...row(0), ...row(1), ...row(2), 0, 0, 0, 1, 0], colorsOnly: true });
}
