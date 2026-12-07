import { useEffect, useState } from 'react';
import { ActiveSelection, FabricImage, Gradient, Line, Shadow, Textbox, type FabricObject } from 'fabric';
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, ArrowDown, ArrowDownToLine, ArrowUp, ArrowUpToLine, Copy, FlipHorizontal2,
  FlipVertical2, Lock, Trash2, Unlock, AlignHorizontalJustifyCenter, AlignVerticalJustifyCenter, AlignStartVertical,
  AlignEndVertical, AlignStartHorizontal, AlignEndHorizontal, Image as ImageIcon, CheckCircle2, AlertTriangle,
} from 'lucide-react';
import { useEditor } from '../editor/context';
import { DEFAULT_ADJUST, iconParts, tintStroked, type ImageAdjust, type MaskType } from '../editor/Editor';
import { FORMATS } from '../editor/formats';
import { contrastRatio, toHex } from '../editor/color';
import { WEIGHT_LABELS, fontWeights, loadFont } from '../editor/fonts';
import { FontPicker } from './FontPicker';
import { Button, ColorField, IconButton, Section, Segmented, Select, Slider, Toggle, cx } from './ui';

export function PropertiesPanel() {
  const editor = useEditor();
  const o = editor.active;

  let body: React.ReactNode;
  if (!o) body = <DesignProps />;
  else if (o instanceof ActiveSelection) body = <MultiProps />;
  else if (o instanceof Textbox) body = <TextProps t={o} />;
  else if (o instanceof FabricImage) body = <ImageProps img={o} />;
  else body = <ShapeProps o={o} />;

  return (
    <aside className="scroll-thin w-[288px] shrink-0 overflow-x-hidden overflow-y-auto border-l border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div key={o?.vsId ?? (o ? 'multi' : 'none')} className="animate-in">{body}</div>
    </aside>
  );
}

function Header({ title, o }: { title: string; o?: FabricObject }) {
  const editor = useEditor();
  return (
    <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3 dark:border-zinc-800/80">
      <h2 className="text-sm font-semibold">{title}</h2>
      {o && (
        <div className="flex -mr-1.5">
          <IconButton title={o.vsMeta?.locked ? 'Entsperren' : 'Sperren'} onClick={() => editor.toggleLock(o)}>{o.vsMeta?.locked ? <Lock size={15} /> : <Unlock size={15} />}</IconButton>
          <IconButton title="Duplizieren (Strg+D)" onClick={() => editor.duplicate()}><Copy size={15} /></IconButton>
          <IconButton title="Löschen (Entf)" onClick={() => editor.deleteSelection()} className="hover:!text-red-600"><Trash2 size={15} /></IconButton>
        </div>
      )}
    </div>
  );
}

// ---------- Kein Element gewählt: Design-Einstellungen ----------

function DesignProps() {
  const editor = useEditor();
  const fmt = FORMATS.find((f) => f.width === editor.width && f.height === editor.height)?.id ?? 'custom';
  return (
    <>
      <Header title="Design" />
      <Section title="Format">
        <Select
          value={fmt}
          onChange={(id) => { const f = FORMATS.find((x) => x.id === id); if (f) editor.setFormat(f.width, f.height); }}
          options={[...FORMATS.map((f) => ({ value: f.id, label: `${f.label} – ${f.width}×${f.height}` })), ...(fmt === 'custom' ? [{ value: 'custom', label: `Eigene Größe – ${editor.width}×${editor.height}` }] : [])]}
        />
      </Section>
      <Section title="Hintergrund">
        <ColorField label="Farbe" value={editor.background} onChange={(c) => editor.setBackground(c)} allowNone />
        <p className="text-[11px] text-zinc-400">Leer = transparent (für PNG/SVG-Export).</p>
      </Section>
      <Section title="Raster & Hilfslinien">
        <Toggle label="Raster anzeigen" checked={editor.showGrid} onChange={(v) => { editor.showGrid = v; editor.emit(); }} />
        {editor.showGrid && <Slider label="Rasterweite" value={editor.gridSize} min={10} max={200} step={5} unit=" px" onChange={(v) => { editor.gridSize = v; editor.emit(); }} />}
        <Toggle label="An Hilfslinien einrasten" checked={editor.snapEnabled} onChange={(v) => { editor.snapEnabled = v; editor.emit(); }} />
      </Section>
      <div className="px-4 py-4 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
        <div className="mb-2 font-medium text-zinc-700 dark:text-zinc-300">Tastenkürzel</div>
        <ul className="space-y-1">
          {[['Strg + Z / Y', 'Rückgängig / Wiederherstellen'], ['Strg + D', 'Duplizieren'], ['Strg + C / V', 'Kopieren / Einfügen'], ['Entf', 'Löschen'], ['Pfeiltasten', 'Verschieben (+ Umschalt: 10 px)'], ['Strg + Mausrad', 'Zoomen'], ['Strg + S', 'Speichern']].map(([k, v]) => (
            <li key={k} className="flex justify-between gap-2"><kbd className="rounded bg-zinc-100 px-1.5 font-sans text-[10px] dark:bg-zinc-800">{k}</kbd><span>{v}</span></li>
          ))}
        </ul>
      </div>
    </>
  );
}

// ---------- Gemeinsame Bereiche ----------

function ArrangeSection({ o }: { o: FabricObject }) {
  const editor = useEditor();
  return (
    <Section title="Anordnen" defaultOpen={false}>
      <div className="grid grid-cols-6 gap-1">
        <IconButton title="Links ausrichten" onClick={() => editor.align('left')}><AlignStartVertical size={15} /></IconButton>
        <IconButton title="Horizontal zentrieren" onClick={() => editor.align('hcenter')}><AlignHorizontalJustifyCenter size={15} /></IconButton>
        <IconButton title="Rechts ausrichten" onClick={() => editor.align('right')}><AlignEndVertical size={15} /></IconButton>
        <IconButton title="Oben ausrichten" onClick={() => editor.align('top')}><AlignStartHorizontal size={15} /></IconButton>
        <IconButton title="Vertikal zentrieren" onClick={() => editor.align('vcenter')}><AlignVerticalJustifyCenter size={15} /></IconButton>
        <IconButton title="Unten ausrichten" onClick={() => editor.align('bottom')}><AlignEndHorizontal size={15} /></IconButton>
      </div>
      <div className="grid grid-cols-4 gap-1">
        <IconButton title="Ganz nach vorne" onClick={() => editor.arrange('front')} className="w-full"><ArrowUpToLine size={15} /></IconButton>
        <IconButton title="Eine Ebene nach vorne" onClick={() => editor.arrange('forward')} className="w-full"><ArrowUp size={15} /></IconButton>
        <IconButton title="Eine Ebene nach hinten" onClick={() => editor.arrange('backward')} className="w-full"><ArrowDown size={15} /></IconButton>
        <IconButton title="Ganz nach hinten" onClick={() => editor.arrange('back')} className="w-full"><ArrowDownToLine size={15} /></IconButton>
      </div>
      <TransformFields o={o} />
    </Section>
  );
}

function TransformFields({ o }: { o: FabricObject }) {
  const editor = useEditor();
  const r = o.getBoundingRect();
  const field = (label: string, value: number, set: (v: number) => void) => (
    <label className="flex items-center gap-1.5 rounded-lg bg-zinc-100 px-2 dark:bg-zinc-900">
      <span className="text-[10px] font-medium text-zinc-400">{label}</span>
      <input
        key={Math.round(value)}
        defaultValue={Math.round(value)}
        onBlur={(e) => { const v = parseFloat(e.target.value); if (!Number.isNaN(v)) set(v); }}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
        className="h-7 w-full bg-transparent text-xs tabular-nums outline-none"
      />
    </label>
  );
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {field('X', r.left, (v) => editor.update(o, { left: (o.left ?? 0) + (v - r.left) }, true))}
      {field('Y', r.top, (v) => editor.update(o, { top: (o.top ?? 0) + (v - r.top) }, true))}
      {field('B', o.getScaledWidth(), (v) => editor.update(o, { scaleX: v / (o.width || 1) }, true))}
      {field('H', o.getScaledHeight(), (v) => editor.update(o, { scaleY: v / (o.height || 1) }, true))}
      {field('°', o.angle ?? 0, (v) => { o.rotate(v); editor.update(o, {}, true); })}
    </div>
  );
}

function OpacitySlider({ o }: { o: FabricObject }) {
  const editor = useEditor();
  return <Slider label="Deckkraft" value={Math.round((o.opacity ?? 1) * 100)} min={0} max={100} unit="%" onChange={(v) => editor.update(o, { opacity: v / 100 })} />;
}

function ShadowSection({ o }: { o: FabricObject }) {
  const editor = useEditor();
  const s = o.shadow instanceof Shadow ? o.shadow : null;
  const cur = { color: toHex(s?.color, '#000000'), blur: s?.blur ?? 20, offsetX: s?.offsetX ?? 0, offsetY: s?.offsetY ?? 8 };
  const alpha = s ? parseAlpha(s.color) : 0.35;
  const set = (patch: Partial<typeof cur> & { alpha?: number }) => {
    const next = { ...cur, ...patch };
    const a = patch.alpha ?? alpha;
    editor.setShadow(o, { ...next, color: hexA(next.color, a) });
  };
  return (
    <Section title="Schatten" defaultOpen={!!s} action={<MiniToggle on={!!s} onChange={(on) => editor.setShadow(o, on ? { color: 'rgba(0,0,0,0.35)', blur: 20, offsetX: 0, offsetY: 8 } : null)} />}>
      {s ? (
        <>
          <ColorField label="Farbe" value={cur.color} onChange={(c) => set({ color: c })} />
          <Slider label="Stärke" value={Math.round(alpha * 100)} min={0} max={100} unit="%" onChange={(v) => set({ alpha: v / 100 })} />
          <Slider label="Weichheit" value={cur.blur} min={0} max={100} onChange={(v) => set({ blur: v })} />
          <Slider label="Versatz X" value={cur.offsetX} min={-60} max={60} onChange={(v) => set({ offsetX: v })} />
          <Slider label="Versatz Y" value={cur.offsetY} min={-60} max={60} onChange={(v) => set({ offsetY: v })} />
        </>
      ) : <p className="text-xs text-zinc-400">Aus</p>}
    </Section>
  );
}

function MiniToggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => onChange(!on)} className={cx('relative h-4 w-7 rounded-full transition-colors', on ? 'bg-accent-500' : 'bg-zinc-200 dark:bg-zinc-700')}>
      <span className={cx('absolute top-0.5 left-0.5 h-3 w-3 rounded-full bg-white shadow transition-transform', on && 'translate-x-3')} />
    </button>
  );
}

function parseAlpha(color: string) {
  const m = color.match(/rgba\([^)]*,\s*([\d.]+)\)/);
  return m ? parseFloat(m[1]) : 1;
}
function hexA(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// ---------- Text ----------

function TextProps({ t }: { t: Textbox }) {
  const editor = useEditor();
  const meta = t.vsMeta!;
  const family = (t.fontFamily as string) || 'Inter';
  const weights = fontWeights(family);
  const fill = typeof t.fill === 'string' ? t.fill : meta.gradient?.from ?? '#111111';
  const grad = meta.gradient;

  return (
    <>
      <Header title="Text" o={t} />
      <Section title="Schrift">
        <FontPicker value={family} onChange={async (f) => { await loadFont(f); const ws = fontWeights(f); const w = Number(t.fontWeight); editor.update(t, { fontFamily: f, fontWeight: ws.includes(w) ? w : ws.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a)) }, true); }} />
        <div className="grid grid-cols-2 gap-2">
          <Select value={String(t.fontWeight)} onChange={(v) => editor.update(t, { fontWeight: Number(v) }, true)} options={weights.map((w) => ({ value: String(w), label: `${WEIGHT_LABELS[w] ?? w}` }))} />
          <Segmented
            value={t.fontStyle === 'italic' ? 'i' : t.underline ? 'u' : '-'}
            onChange={(v) => editor.update(t, { fontStyle: v === 'i' && t.fontStyle !== 'italic' ? 'italic' : 'normal', underline: v === 'u' ? !t.underline : t.underline }, true)}
            options={[{ value: 'i', label: <i className="font-serif">I</i>, title: 'Kursiv' }, { value: 'u', label: <u>U</u>, title: 'Unterstrichen' }]}
          />
        </div>
        <Slider label="Größe" value={Math.round(t.fontSize ?? 40)} min={6} max={600} unit=" px" onChange={(v) => editor.update(t, { fontSize: v })} />
        <Slider label="Zeilenabstand" value={t.lineHeight ?? 1.16} min={0.6} max={3} step={0.05} onChange={(v) => editor.update(t, { lineHeight: v })} />
        <Slider label="Zeichenabstand" value={t.charSpacing ?? 0} min={-200} max={1000} step={5} onChange={(v) => editor.update(t, { charSpacing: v })} />
        <Segmented
          value={t.textAlign ?? 'left'}
          onChange={(v) => editor.update(t, { textAlign: v }, true)}
          options={[
            { value: 'left', label: <AlignLeft size={15} />, title: 'Links' },
            { value: 'center', label: <AlignCenter size={15} />, title: 'Zentriert' },
            { value: 'right', label: <AlignRight size={15} />, title: 'Rechts' },
            { value: 'justify', label: <AlignJustify size={15} />, title: 'Blocksatz' },
          ]}
        />
        <Toggle label="GROSSBUCHSTABEN" checked={t.text === t.text?.toUpperCase() && /[a-zäöü]/i.test(t.text ?? '')} onChange={(v) => editor.update(t, { text: v ? t.text?.toUpperCase() : capitalize(t.text ?? '') }, true)} />
      </Section>

      <Section title="Farbe">
        <Segmented value={grad ? 'g' : 's'} onChange={(v) => editor.setTextGradient(t, v === 'g' ? { from: fill, to: '#ff5c8a', angle: 0 } : null)} options={[{ value: 's', label: 'Einfarbig' }, { value: 'g', label: 'Farbverlauf' }]} />
        {grad ? (
          <>
            <div className="h-3 rounded-full" style={{ background: `linear-gradient(${grad.angle + 90}deg, ${grad.from}, ${grad.to})` }} />
            <ColorField label="Von" value={grad.from} onChange={(c) => editor.setTextGradient(t, { ...grad, from: c })} />
            <ColorField label="Nach" value={grad.to} onChange={(c) => editor.setTextGradient(t, { ...grad, to: c })} />
            <Slider label="Winkel" value={grad.angle} min={0} max={360} unit="°" onChange={(v) => editor.setTextGradient(t, { ...grad, angle: v })} />
          </>
        ) : (
          <ColorField label="Textfarbe" value={toHex(fill)} onChange={(c) => editor.update(t, { fill: c })} />
        )}
        <OpacitySlider o={t} />
        <ContrastCheck t={t} />
      </Section>

      <Section title="Kontur" defaultOpen={!!t.stroke && (t.strokeWidth ?? 0) > 0} action={<MiniToggle on={!!t.stroke && (t.strokeWidth ?? 0) > 0} onChange={(on) => editor.update(t, on ? { stroke: '#111111', strokeWidth: Math.max(1, Math.round((t.fontSize ?? 40) / 25)), paintFirst: 'stroke', strokeLineJoin: 'round' } : { stroke: null, strokeWidth: 0 }, true)} />}>
        {t.stroke && (t.strokeWidth ?? 0) > 0 ? (
          <>
            <ColorField label="Farbe" value={toHex(t.stroke)} onChange={(c) => editor.update(t, { stroke: c })} />
            <Slider label="Stärke" value={t.strokeWidth ?? 1} min={0.5} max={40} step={0.5} onChange={(v) => editor.update(t, { strokeWidth: v })} />
            <Toggle label="Nur Umriss (hohl)" checked={t.fill === 'transparent'} onChange={(v) => editor.update(t, { fill: v ? 'transparent' : '#111111', paintFirst: v ? 'fill' : 'stroke' }, true)} />
          </>
        ) : <p className="text-xs text-zinc-400">Aus</p>}
      </Section>

      <ShadowSection o={t} />

      <Section title="Text auf Kurve" defaultOpen={!!meta.curve}>
        <Slider label="Krümmung" value={meta.curve ?? 0} min={-100} max={100} onChange={(v) => editor.setTextCurve(t, v)} />
        <p className="text-[11px] text-zinc-400">Positiv = Bogen nach oben, negativ = nach unten. Am besten für kurze, einzeilige Texte.</p>
      </Section>

      <Section title="Hintergrund hinter dem Text" defaultOpen={!!t.backgroundColor || !!t.textBackgroundColor}>
        <ColorField label="Fläche" value={toHex(t.backgroundColor, '')} onChange={(c) => editor.update(t, { backgroundColor: c })} allowNone />
        <ColorField label="Markierung" value={toHex(t.textBackgroundColor, '')} onChange={(c) => editor.update(t, { textBackgroundColor: c })} allowNone />
        <p className="text-[11px] text-zinc-400">„Fläche“ füllt das ganze Textfeld, „Markierung“ hinterlegt nur die Zeilen.</p>
      </Section>

      <ArrangeSection o={t} />
    </>
  );
}

function capitalize(s: string) {
  return s.toLowerCase().replace(/(^|[.!?]\s+|\n)(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
}

function ContrastCheck({ t }: { t: Textbox }) {
  const editor = useEditor();
  const [bg, setBg] = useState<string | null>(null);
  const textColor = typeof t.fill === 'string' ? t.fill : (t.fill instanceof Gradient ? t.fill.colorStops[0]?.color : '#000000');
  useEffect(() => {
    const id = setTimeout(() => setBg(editor.sampleBehind(t)), 150);
    return () => clearTimeout(id);
  }, [editor, t, editor.version]);
  if (!bg || textColor === 'transparent') return null;
  const ratio = contrastRatio(toHex(textColor), bg);
  // „Großer Text“ nach WCAG, bezogen auf die übliche Darstellung (Post ≈ halb so groß wie das Original)
  const rel = (t.fontSize ?? 0) * (t.scaleY ?? 1) / Math.min(editor.width, editor.height);
  const large = rel >= 0.04 || (rel >= 0.03 && Number(t.fontWeight) >= 600);
  const aa = ratio >= (large ? 3 : 4.5);
  const aaa = ratio >= (large ? 4.5 : 7);
  return (
    <div className={cx('flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs', aa ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300')}>
      {aa ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
      <div className="flex-1">
        <div className="font-medium">Kontrast {ratio.toFixed(1)} : 1</div>
        <div className="opacity-80">{aaa ? 'Sehr gut lesbar (AAA)' : aa ? 'Gut lesbar (AA)' : 'Schwer lesbar – Farbe anpassen'}</div>
      </div>
      <span className="h-6 w-6 rounded-md ring-1 ring-black/10" style={{ background: bg }} title={`Hintergrund ${bg}`} />
    </div>
  );
}

// ---------- Bild ----------

const MASKS: { value: MaskType; label: string; svg: string }[] = [
  { value: 'none', label: 'Ohne', svg: '<rect x="5" y="7" width="22" height="18" />' },
  { value: 'rounded', label: 'Abgerundet', svg: '<rect x="5" y="7" width="22" height="18" rx="5" />' },
  { value: 'circle', label: 'Kreis', svg: '<circle cx="16" cy="16" r="10" />' },
  { value: 'blob', label: 'Blob', svg: '<path transform="translate(5 5) scale(.072)" d="M 152 18 C 214 6 286 44 300 110 C 314 176 288 232 236 272 C 184 312 112 316 64 280 C 16 244 -8 182 8 124 C 24 66 90 30 152 18 Z" />' },
  { value: 'arch', label: 'Bogen', svg: '<path d="M7 27 V15 A9 9 0 0 1 25 15 V27 Z" />' },
  { value: 'hexagon', label: 'Sechseck', svg: '<path d="M16 5 L26 10.5 L26 21.5 L16 27 L6 21.5 L6 10.5 Z" />' },
];

const FILTER_PRESETS: { label: string; adjust: Partial<ImageAdjust> }[] = [
  { label: 'Original', adjust: {} },
  { label: 'Hell', adjust: { brightness: 18, contrast: -5, saturation: 5 } },
  { label: 'Kräftig', adjust: { contrast: 22, saturation: 35 } },
  { label: 'Matt', adjust: { contrast: -25, saturation: -25, brightness: 8 } },
  { label: 'S/W', adjust: { grayscale: true, contrast: 15 } },
  { label: 'Duotone', adjust: { duotone: { dark: '#1d1b4b', light: '#ff9b85' } } },
];

function ImageProps({ img }: { img: FabricImage }) {
  const editor = useEditor();
  const meta = img.vsMeta!;
  const adjust = { ...DEFAULT_ADJUST, ...meta.adjust };
  const crop = meta.crop ?? { l: 0, t: 0, r: 0, b: 0 };
  const setAdj = (patch: Partial<ImageAdjust>) => editor.applyImageAdjust(img, { ...adjust, ...patch });
  const overlay = editor.overlay;
  const thumb = img.getSrc();

  return (
    <>
      <Header title={meta.isBackground ? 'Hintergrundbild' : 'Bild'} o={img} />

      {meta.isBackground ? (
        <Section title="Farb-Overlay">
          <Toggle label="Overlay aktiv" checked={!!overlay} onChange={(v) => editor.setOverlay(v ? '#000000' : null, 0.35)} />
          {overlay && (
            <>
              <ColorField label="Farbe" value={toHex(overlay.fill)} onChange={(c) => editor.setOverlay(c, overlay.opacity ?? 0.35)} />
              <Slider label="Transparenz" value={Math.round((overlay.opacity ?? 0.35) * 100)} min={0} max={100} unit="%" onChange={(v) => editor.setOverlay(toHex(overlay.fill), v / 100)} />
            </>
          )}
          <Button className="w-full" size="sm" onClick={() => {
            editor.updateMeta(img, { isBackground: false, locked: false, name: 'Bild' });
            img.set({ lockMovementX: false, lockMovementY: false, lockScalingX: false, lockScalingY: false, lockRotation: false, hasControls: true });
            editor.canvas.requestRenderAll(); editor.commit();
          }}>Als normales Bild lösen</Button>
        </Section>
      ) : (
        <div className="border-b border-zinc-100 px-4 py-3 dark:border-zinc-800/80">
          <Button className="w-full" onClick={() => { editor.setAsBackground(img); editor.setOverlay('#000000', 0.25); }}>
            <ImageIcon size={15} /> Als Hintergrund setzen
          </Button>
        </div>
      )}

      <Section title="Filter">
        <div className="grid grid-cols-3 gap-1.5">
          {FILTER_PRESETS.map((p) => (
            <button key={p.label} onClick={() => editor.applyImageAdjust(img, { ...DEFAULT_ADJUST, ...p.adjust })} className="group text-center">
              <div className="aspect-square overflow-hidden rounded-lg ring-1 ring-zinc-200 transition-all group-hover:ring-2 group-hover:ring-accent-400 dark:ring-zinc-800">
                <img src={thumb} alt="" className="h-full w-full object-cover" style={{ filter: cssFilter({ ...DEFAULT_ADJUST, ...p.adjust }) }} />
              </div>
              <span className="text-[10px] text-zinc-500">{p.label}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Regler">
        <Slider label="Helligkeit" value={adjust.brightness} min={-100} max={100} onChange={(v) => setAdj({ brightness: v })} />
        <Slider label="Kontrast" value={adjust.contrast} min={-100} max={100} onChange={(v) => setAdj({ contrast: v })} />
        <Slider label="Sättigung" value={adjust.saturation} min={-100} max={100} onChange={(v) => setAdj({ saturation: v })} />
        <Slider label="Unschärfe" value={adjust.blur} min={0} max={100} onChange={(v) => setAdj({ blur: v })} />
        <Toggle label="Schwarzweiß" checked={adjust.grayscale} onChange={(v) => setAdj({ grayscale: v, duotone: null })} />
        <Toggle label="Duotone" checked={!!adjust.duotone} onChange={(v) => setAdj({ duotone: v ? { dark: '#1d1b4b', light: '#ff9b85' } : null, grayscale: false })} />
        {adjust.duotone && (
          <>
            <ColorField label="Schatten" value={adjust.duotone.dark} onChange={(c) => setAdj({ duotone: { ...adjust.duotone!, dark: c } })} />
            <ColorField label="Lichter" value={adjust.duotone.light} onChange={(c) => setAdj({ duotone: { ...adjust.duotone!, light: c } })} />
          </>
        )}
        <Button size="sm" variant="ghost" className="w-full" onClick={() => editor.applyImageAdjust(img, { ...DEFAULT_ADJUST })}>Zurücksetzen</Button>
      </Section>

      {!meta.isBackground && (
        <>
          <Section title="Form & Maske">
            <div className="grid grid-cols-6 gap-1">
              {MASKS.map((m) => (
                <button key={m.value} title={m.label} onClick={() => editor.applyMask(img, m.value, m.value === 'rounded' && !meta.radius ? 25 : undefined)} className={cx('flex aspect-square items-center justify-center rounded-lg transition-colors', meta.mask === m.value ? 'bg-accent-50 text-accent-600 ring-1 ring-accent-300 dark:bg-accent-500/15 dark:text-accent-400' : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800')}>
                  <svg viewBox="0 0 32 32" width="20" height="20" fill="currentColor" dangerouslySetInnerHTML={{ __html: m.svg }} />
                </button>
              ))}
            </div>
            {meta.mask === 'rounded' && <Slider label="Ecken abrunden" value={meta.radius ?? 0} min={0} max={100} unit="%" onChange={(v) => editor.applyMask(img, 'rounded', v)} />}
            <div className="grid grid-cols-2 gap-1.5">
              <Button size="sm" onClick={() => editor.flip(img, 'x')}><FlipHorizontal2 size={14} /> Spiegeln ↔</Button>
              <Button size="sm" onClick={() => editor.flip(img, 'y')}><FlipVertical2 size={14} /> Spiegeln ↕</Button>
            </div>
          </Section>

          <Section title="Rahmen" defaultOpen={(img.strokeWidth ?? 0) > 0 && !!img.stroke} action={<MiniToggle on={(img.strokeWidth ?? 0) > 0 && !!img.stroke} onChange={(on) => editor.update(img, on ? { stroke: '#ffffff', strokeWidth: Math.round(img.width * 0.03) } : { stroke: null, strokeWidth: 0 }, true)} />}>
            {(img.strokeWidth ?? 0) > 0 && img.stroke ? (
              <>
                <ColorField label="Farbe" value={toHex(img.stroke)} onChange={(c) => editor.update(img, { stroke: c })} />
                <Slider label="Stärke" value={img.strokeWidth ?? 0} min={1} max={Math.round(img.width * 0.15)} onChange={(v) => editor.update(img, { strokeWidth: v })} />
              </>
            ) : <p className="text-xs text-zinc-400">Aus</p>}
          </Section>

          <Section title="Zuschneiden" defaultOpen={false}>
            <Slider label="Links" value={Math.round(crop.l * 100)} min={0} max={45} unit="%" onChange={(v) => editor.setCrop(img, { ...crop, l: v / 100 })} />
            <Slider label="Rechts" value={Math.round(crop.r * 100)} min={0} max={45} unit="%" onChange={(v) => editor.setCrop(img, { ...crop, r: v / 100 })} />
            <Slider label="Oben" value={Math.round(crop.t * 100)} min={0} max={45} unit="%" onChange={(v) => editor.setCrop(img, { ...crop, t: v / 100 })} />
            <Slider label="Unten" value={Math.round(crop.b * 100)} min={0} max={45} unit="%" onChange={(v) => editor.setCrop(img, { ...crop, b: v / 100 })} />
            <Button size="sm" variant="ghost" className="w-full" onClick={() => editor.setCrop(img, { l: 0, t: 0, r: 0, b: 0 })}>Zuschnitt zurücksetzen</Button>
          </Section>
        </>
      )}

      <Section title="Darstellung"><OpacitySlider o={img} /></Section>
      <ShadowSection o={img} />
      {!meta.isBackground && <ArrangeSection o={img} />}
    </>
  );
}

function cssFilter(a: ImageAdjust) {
  if (a.duotone) return 'grayscale(1) sepia(.6) hue-rotate(-30deg) saturate(2)';
  return `brightness(${1 + a.brightness / 200}) contrast(${1 + a.contrast / 100}) saturate(${1 + a.saturation / 100}) ${a.grayscale ? 'grayscale(1)' : ''}`;
}

// ---------- Formen, Linien, Symbole ----------

function ShapeProps({ o }: { o: FabricObject }) {
  const editor = useEditor();
  const kind = o.vsMeta?.kind;
  const isLine = kind === 'line' || o instanceof Line;
  const isIcon = kind === 'icon';
  const isRect = o.type === 'rect';

  const parts = iconParts(o);
  const iconColor = () => toHex(parts[0]?.stroke ?? parts[0]?.fill, '#111111');
  const setIconColor = (c: string) => { tintStroked(o, c); editor.update(o, {}); };
  const setIconStroke = (w: number) => { parts.forEach((p) => p.set({ strokeWidth: w })); o.dirty = true; editor.update(o, {}); };
  const iconStroke = parts[0]?.strokeWidth ?? 2;

  return (
    <>
      <Header title={isIcon ? 'Symbol' : isLine ? 'Linie' : 'Form'} o={o} />
      <Section title="Farbe">
        {isIcon ? (
          <>
            <ColorField label="Farbe" value={iconColor()} onChange={setIconColor} />
            <Slider label="Strichstärke" value={iconStroke} min={0.5} max={4} step={0.25} onChange={setIconStroke} />
          </>
        ) : isLine ? (
          <>
            <ColorField label="Farbe" value={toHex(o.stroke)} onChange={(c) => editor.update(o, { stroke: c })} />
            <Slider label="Stärke" value={o.strokeWidth ?? 1} min={1} max={60} onChange={(v) => editor.update(o, { strokeWidth: v })} />
            <Segmented value={o.strokeDashArray?.length ? 'd' : 's'} onChange={(v) => editor.update(o, { strokeDashArray: v === 'd' ? [(o.strokeWidth ?? 4) * 2, (o.strokeWidth ?? 4) * 2] : null }, true)} options={[{ value: 's', label: 'Durchgezogen' }, { value: 'd', label: 'Gestrichelt' }]} />
          </>
        ) : (
          <>
            <ColorField label="Füllung" value={toHex(o.fill, '')} onChange={(c) => editor.update(o, { fill: c || 'transparent' })} allowNone />
            <ColorField label="Kontur" value={toHex(o.stroke, '')} onChange={(c) => editor.update(o, { stroke: c || null, strokeWidth: c ? Math.max(o.strokeWidth || 0, 4) : 0 })} allowNone />
            {!!o.stroke && <Slider label="Konturstärke" value={o.strokeWidth ?? 0} min={0} max={60} onChange={(v) => editor.update(o, { strokeWidth: v })} />}
            {isRect && <Slider label="Ecken abrunden" value={Math.round((o as unknown as { rx: number }).rx ?? 0)} min={0} max={Math.round(Math.min(o.width, o.height) / 2)} onChange={(v) => editor.update(o, { rx: v, ry: v })} />}
          </>
        )}
        <OpacitySlider o={o} />
      </Section>
      <ShadowSection o={o} />
      <ArrangeSection o={o} />
    </>
  );
}

function MultiProps() {
  const editor = useEditor();
  const n = editor.activeObjects.length;
  return (
    <>
      <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-3 dark:border-zinc-800/80">
        <h2 className="text-sm font-semibold">{n} Elemente</h2>
        <div className="-mr-1.5 flex">
          <IconButton title="Duplizieren" onClick={() => editor.duplicate()}><Copy size={15} /></IconButton>
          <IconButton title="Löschen" onClick={() => editor.deleteSelection()}><Trash2 size={15} /></IconButton>
        </div>
      </div>
      <Section title="Ausrichten auf der Fläche">
        <div className="grid grid-cols-6 gap-1">
          <IconButton title="Links" onClick={() => editor.align('left')}><AlignStartVertical size={15} /></IconButton>
          <IconButton title="Mitte" onClick={() => editor.align('hcenter')}><AlignHorizontalJustifyCenter size={15} /></IconButton>
          <IconButton title="Rechts" onClick={() => editor.align('right')}><AlignEndVertical size={15} /></IconButton>
          <IconButton title="Oben" onClick={() => editor.align('top')}><AlignStartHorizontal size={15} /></IconButton>
          <IconButton title="Mitte" onClick={() => editor.align('vcenter')}><AlignVerticalJustifyCenter size={15} /></IconButton>
          <IconButton title="Unten" onClick={() => editor.align('bottom')}><AlignEndHorizontal size={15} /></IconButton>
        </div>
      </Section>
    </>
  );
}
