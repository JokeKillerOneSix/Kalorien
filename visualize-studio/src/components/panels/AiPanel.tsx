import { useState } from 'react';
import { FabricImage, Textbox } from 'fabric';
import { Eraser, KeyRound, LayoutGrid, Palette, Sparkles, Wand2 } from 'lucide-react';
import { useEditor, useToast } from '../../editor/context';
import { AiError, bgSettings, imageSettings, layoutSettings, removeBackground, suggestLayouts, textToImage } from '../../ai/providers';
import { getSetting, setSetting, type SettingKey } from '../../ai/settings';
import { applyPaletteToDesign, paletteFromDesignImage } from '../../editor/palette';
import { readableOn } from '../../editor/color';
import { applySpec, renderSpecPreview, type DesignSpec } from '../../editor/spec';
import { Button, PanelTitle, Section, Segmented, Select, Spinner, TextInput, cx } from '../ui';

const STYLES = ['Foto', 'Illustration', '3D', 'Aquarell', 'Minimalistisch', 'Retro'];
const generated: string[] = [];

export function AiPanel() {
  const editor = useEditor();
  const toast = useToast();
  const sel = editor.active;
  const selImage = sel instanceof FabricImage ? sel : undefined;

  // Text zu Bild
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState('Foto');
  const [aspect, setAspect] = useState<'square' | 'portrait' | 'landscape'>('square');
  const [genBusy, setGenBusy] = useState(false);
  const [, force] = useState(0);

  // Hintergrund & Palette & Layouts
  const [bgBusy, setBgBusy] = useState(false);
  const [palette, setPalette] = useState<string[]>([]);
  const [layouts, setLayouts] = useState<{ spec: DesignSpec; preview: string }[]>([]);
  const [layoutBusy, setLayoutBusy] = useState(false);
  const [settingsVersion, setSettingsVersion] = useState(0);

  const fail = (e: unknown) => toast(e instanceof AiError ? e.message : `Fehler: ${(e as Error).message ?? e}`, 'error');

  const generate = async () => {
    if (!prompt.trim()) { toast('Beschreibe zuerst, was auf dem Bild zu sehen sein soll.', 'error'); return; }
    setGenBusy(true);
    try {
      const url = await textToImage(`${prompt.trim()}. Stil: ${style}.`, aspect);
      generated.unshift(url);
      await editor.addImage(url);
      force((x) => x + 1);
    } catch (e) { fail(e); } finally { setGenBusy(false); }
  };

  const removeBg = async () => {
    if (!selImage) { toast('Markiere zuerst ein Bild auf der Fläche.', 'error'); return; }
    setBgBusy(true);
    try {
      const el = selImage.getElement() as HTMLImageElement;
      const c = document.createElement('canvas');
      c.width = el.naturalWidth || el.width; c.height = el.naturalHeight || el.height;
      c.getContext('2d')!.drawImage(el, 0, 0);
      const result = await removeBackground(c.toDataURL('image/png'));
      await editor.replaceImageSource(selImage, result);
      toast('Hintergrund entfernt', 'success');
    } catch (e) { fail(e); } finally { setBgBusy(false); }
  };

  const extract = () => {
    const p = paletteFromDesignImage(editor);
    if (!p) { toast('Füge zuerst ein Bild ein.', 'error'); return; }
    setPalette(p);
  };

  const makeLayouts = async () => {
    setLayoutBusy(true);
    try {
      const objs = editor.canvas.getObjects();
      const texts = objs.filter((o): o is Textbox => o instanceof Textbox).sort((a, b) => (b.fontSize ?? 0) - (a.fontSize ?? 0));
      const img = objs.find((o): o is FabricImage => o instanceof FabricImage);
      const imgSrc = img ? imageSourceFor(img) : undefined;
      const pal = (img ? paletteFromDesignImage(editor) : null) ?? ['#f6f4ef', '#5b5bf6', '#151515'];
      const specs = await suggestLayouts({
        heading: texts[0]?.text ?? '',
        body: (texts[1]?.text ?? '').slice(0, 220),
        hasImage: !!img,
        palette: pal,
        width: editor.width,
        height: editor.height,
      });
      const withPreviews = await Promise.all(specs.map(async (spec) => ({ spec, preview: await renderSpecPreview(spec, editor.width, editor.height, imgSrc, 260) })));
      setLayouts(withPreviews);
    } catch (e) { fail(e); } finally { setLayoutBusy(false); }
  };

  const img = imageSettings(), bg = bgSettings(), lay = layoutSettings();
  void settingsVersion;

  return (
    <div className="pb-6">
      <PanelTitle sub="Bilder erzeugen, freistellen, Farben und Layouts vorschlagen lassen.">KI-Werkzeuge</PanelTitle>

      <Section title="Text zu Bild">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
          placeholder="z. B. Eine Tasse Kaffee auf einem Holztisch im Morgenlicht"
          className="w-full resize-none rounded-lg border border-zinc-200 bg-white p-2.5 text-sm outline-none placeholder:text-zinc-400 focus:border-accent-400 focus:ring-2 focus:ring-accent-500/15 dark:border-zinc-700 dark:bg-zinc-900"
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) generate(); }}
        />
        <div className="flex flex-wrap gap-1">
          {STYLES.map((s) => (
            <button key={s} onClick={() => setStyle(s)} className={cx('rounded-full px-2.5 py-1 text-[11px] transition-colors', style === s ? 'bg-accent-500 text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300')}>{s}</button>
          ))}
        </div>
        <Segmented value={aspect} onChange={setAspect} options={[{ value: 'square', label: 'Quadrat' }, { value: 'portrait', label: 'Hoch' }, { value: 'landscape', label: 'Quer' }]} />
        <Button variant="primary" className="w-full" onClick={generate} disabled={genBusy}>
          {genBusy ? <><Spinner size={14} /> Wird erzeugt …</> : <><Sparkles size={15} /> Bild erzeugen</>}
        </Button>
        {!img.apiKey && img.provider !== 'none' && <Hint>Noch kein API-Schlüssel für die Bild-KI hinterlegt (siehe Einstellungen unten).</Hint>}
        {generated.length > 0 && (
          <div className="grid grid-cols-3 gap-1.5">
            {generated.map((g, i) => (
              <button key={i} onClick={() => editor.addImage(g)} className="aspect-square overflow-hidden rounded-lg ring-1 ring-zinc-200 dark:ring-zinc-800"><img src={g} alt="" className="h-full w-full object-cover" /></button>
            ))}
          </div>
        )}
      </Section>

      <Section title="Hintergrund entfernen">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{selImage ? 'Das markierte Bild wird freigestellt.' : 'Markiere ein Bild auf der Fläche.'}</p>
        <Button className="w-full" onClick={removeBg} disabled={bgBusy || !selImage}>
          {bgBusy ? <><Spinner size={14} /> Wird freigestellt …</> : <><Eraser size={15} /> Hintergrund entfernen</>}
        </Button>
        {!bg.apiKey && bg.provider !== 'none' && <Hint>Noch kein API-Schlüssel für remove.bg hinterlegt.</Hint>}
      </Section>

      <Section title="Farbpalette aus Bild">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">Liest die wichtigsten Farben aus {selImage ? 'dem markierten' : 'dem ersten'} Bild aus. Funktioniert ohne Internet.</p>
        <Button className="w-full" onClick={extract}><Palette size={15} /> Farben auslesen</Button>
        {palette.length > 0 && (
          <div className="animate-in space-y-2">
            <div className="flex overflow-hidden rounded-xl ring-1 ring-black/5">
              {palette.map((c) => (
                <div key={c} className="flex h-12 flex-1 items-end justify-center pb-1 text-[9px] font-medium uppercase" style={{ background: c, color: readableOn(c) }}>{c.slice(1)}</div>
              ))}
            </div>
            <Button variant="primary" className="w-full" onClick={() => { applyPaletteToDesign(editor, palette); toast('Palette angewendet', 'success'); }}>
              <Wand2 size={15} /> Auf ganzes Design anwenden
            </Button>
          </div>
        )}
      </Section>

      <Section title="Layout-Vorschläge">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">Aus deinen Texten und deinem Bild entstehen drei Varianten. Ein Klick übernimmt sie.</p>
        <Button className="w-full" onClick={makeLayouts} disabled={layoutBusy}>
          {layoutBusy ? <><Spinner size={14} /> Entwürfe entstehen …</> : <><LayoutGrid size={15} /> 3 Layouts vorschlagen</>}
        </Button>
        <p className="text-[11px] text-zinc-400">{lay.provider === 'anthropic' && lay.apiKey ? 'Nutzt Claude für die Vorschläge.' : 'Lokale Vorschläge (ohne KI-Dienst). Mit Claude-Schlüssel werden sie individueller.'}</p>
        {layouts.length > 0 && (
          <div className="animate-in grid grid-cols-3 gap-2">
            {layouts.map((l, i) => (
              <button key={i} onClick={async () => {
                const firstImg = editor.canvas.getObjects().find((o): o is FabricImage => o instanceof FabricImage);
                await applySpec(editor, l.spec, firstImg ? imageSourceFor(firstImg) : undefined);
                toast(`Layout „${l.spec.name}“ übernommen`, 'success');
              }} className="group">
                <div className="overflow-hidden rounded-lg ring-1 ring-zinc-200 transition-all group-hover:-translate-y-0.5 group-hover:shadow-md group-hover:ring-accent-400 dark:ring-zinc-800" style={{ aspectRatio: `${editor.width}/${editor.height}` }}>
                  <img src={l.preview} alt={l.spec.name} className="h-full w-full object-cover" />
                </div>
                <div className="mt-1 truncate text-[10px] text-zinc-500">{l.spec.name}</div>
              </button>
            ))}
          </div>
        )}
      </Section>

      <Section title="Einstellungen" defaultOpen={false} action={<KeyRound size={13} className="text-zinc-400" />}>
        <p className="text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
          Schlüssel werden nur in diesem Browser gespeichert und überschreiben <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">visualize.config.ts</code>.
        </p>
        <SettingRow label="Bild-KI" providerKey="imageProvider" keyKey="imageKey" provider={img.provider} options={[{ value: 'openai', label: 'OpenAI' }, { value: 'stability', label: 'Stability AI' }, { value: 'none', label: 'Aus' }]} onChange={() => setSettingsVersion((v) => v + 1)} />
        <SettingRow label="Hintergrund" providerKey="bgProvider" keyKey="bgKey" provider={bg.provider} options={[{ value: 'removebg', label: 'remove.bg' }, { value: 'none', label: 'Aus' }]} onChange={() => setSettingsVersion((v) => v + 1)} />
        <SettingRow label="Layouts" providerKey="layoutProvider" keyKey="layoutKey" provider={lay.provider} options={[{ value: 'local', label: 'Lokal (ohne KI)' }, { value: 'anthropic', label: 'Claude (Anthropic)' }]} onChange={() => setSettingsVersion((v) => v + 1)} />
        <div>
          <div className="mb-1 text-xs text-zinc-600 dark:text-zinc-400">Google Fonts (optional, komplette Liste)</div>
          <KeyInput k="googleFontsKey" onChange={() => setSettingsVersion((v) => v + 1)} />
        </div>
      </Section>
    </div>
  );
}

/** Ursprüngliches Bild (ohne Filter) als Datenadresse. */
function imageSourceFor(img: FabricImage) {
  return img.getSrc();
}

function Hint({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] leading-relaxed text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">{children}</p>;
}

function SettingRow({ label, providerKey, keyKey, provider, options, onChange }: {
  label: string; providerKey: SettingKey; keyKey: SettingKey; provider: string; options: { value: string; label: string }[]; onChange: () => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="text-xs text-zinc-600 dark:text-zinc-400">{label}</div>
      <Select value={provider} options={options} onChange={(v) => { setSetting(providerKey, v); onChange(); }} />
      {provider !== 'none' && provider !== 'local' && <KeyInput k={keyKey} onChange={onChange} />}
    </div>
  );
}

function KeyInput({ k, onChange }: { k: SettingKey; onChange: () => void }) {
  const [v, setV] = useState(getSetting(k));
  return (
    <TextInput
      type="password"
      value={v}
      placeholder="API-Schlüssel"
      autoComplete="off"
      className="h-8 text-xs"
      onChange={(e) => setV(e.target.value)}
      onBlur={() => { setSetting(k, v.trim()); onChange(); }}
    />
  );
}
