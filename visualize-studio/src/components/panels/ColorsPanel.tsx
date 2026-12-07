import { useState } from 'react';
import { Dices, Wand2 } from 'lucide-react';
import { useEditor, useToast } from '../../editor/context';
import { tintStroked } from '../../editor/Editor';
import { PALETTE_MODES, generatePalette, randomBaseColor, readableOn, type PaletteMode } from '../../editor/color';
import { applyPaletteToDesign, paletteFromDesignImage } from '../../editor/palette';
import { Button, ColorField, PanelTitle, Segmented } from '../ui';

const PRESETS: { name: string; colors: string[] }[] = [
  { name: 'Sandstrand', colors: ['#f6efe4', '#e7c9a0', '#c98a5b', '#7a4b33', '#2e211b'] },
  { name: 'Nordisch', colors: ['#f4f6f7', '#c9d6df', '#52616b', '#1e2022', '#e3b04b'] },
  { name: 'Waldweg', colors: ['#eef2e6', '#a3b899', '#5b7553', '#2f3e2b', '#d9a441'] },
  { name: 'Neon', colors: ['#0d0d14', '#ff2e88', '#00e5ff', '#f8f32b', '#ffffff'] },
  { name: 'Pastell', colors: ['#fffaf4', '#ffd6e0', '#c1e7e3', '#dcd3ff', '#2b2d42'] },
  { name: 'Corporate', colors: ['#ffffff', '#e8eefc', '#3a6df0', '#13235a', '#ff8a3d'] },
];

export function ColorsPanel() {
  const editor = useEditor();
  const toast = useToast();
  const [base, setBase] = useState('#5b5bf6');
  const [mode, setMode] = useState<PaletteMode>('harmonisch');
  const palette = generatePalette(base, mode);

  /** Farbe auf die Auswahl anwenden – ohne Auswahl wird der Hintergrund gefärbt. */
  const useColor = (c: string) => {
    const objs = editor.activeObjects;
    if (!objs.length) { editor.setBackground(c); return; }
    objs.forEach((o) => {
      if (o.vsMeta?.kind === 'line' || o.vsMeta?.kind === 'icon') tintStroked(o, c);
      else if (o.vsMeta?.kind !== 'image') o.set({ fill: c });
    });
    editor.canvas.requestRenderAll();
    editor.commit();
  };

  const Swatches = ({ colors }: { colors: string[] }) => (
    <div className="flex overflow-hidden rounded-xl ring-1 ring-black/5 dark:ring-white/10">
      {colors.map((c, i) => (
        <button key={i} onClick={() => useColor(c)} title={`${c.toUpperCase()} anwenden`} className="group relative h-12 flex-1 transition-[flex] hover:flex-[1.6]" style={{ background: c }}>
          <span className="absolute inset-x-0 bottom-1 text-center text-[9px] font-medium uppercase opacity-0 transition-opacity group-hover:opacity-100" style={{ color: readableOn(c) }}>{c.slice(1)}</span>
        </button>
      ))}
    </div>
  );

  return (
    <div className="pb-6">
      <PanelTitle sub="Klick auf eine Farbe färbt die Auswahl – ohne Auswahl den Hintergrund.">Farben</PanelTitle>

      <div className="space-y-3 px-4">
        <ColorField label="Hintergrund" value={editor.background} onChange={(c) => editor.setBackground(c)} />
      </div>

      <div className="px-4 pt-5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Paletten-Generator</div>
      <div className="space-y-3 px-4">
        <div className="flex items-center gap-2">
          <div className="flex-1"><ColorField label="Grundfarbe" value={base} onChange={setBase} /></div>
          <button onClick={() => setBase(randomBaseColor())} title="Zufällige Farbe" className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"><Dices size={16} /></button>
        </div>
        <Segmented value={mode} onChange={setMode} options={PALETTE_MODES.map((m) => ({ value: m.id, label: m.label.slice(0, 6) + (m.label.length > 6 ? '.' : ''), title: m.label }))} />
        <Swatches colors={palette} />
        <Button className="w-full" onClick={() => { applyPaletteToDesign(editor, palette); toast('Palette auf das Design angewendet', 'success'); }}>
          <Wand2 size={15} /> Auf ganzes Design anwenden
        </Button>
        <Button className="w-full" variant="ghost" onClick={() => {
          const p = paletteFromDesignImage(editor);
          if (!p) { toast('Füge zuerst ein Bild ein.', 'error'); return; }
          applyPaletteToDesign(editor, p);
          setBase(p[0]);
          toast('Farben aus dem Bild übernommen', 'success');
        }}>
          Farben aus Bild übernehmen
        </Button>
      </div>

      <div className="px-4 pt-5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Fertige Paletten</div>
      <div className="space-y-3 px-4">
        {PRESETS.map((p) => (
          <div key={p.name}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-zinc-600 dark:text-zinc-400">{p.name}</span>
              <button onClick={() => applyPaletteToDesign(editor, p.colors)} className="text-accent-600 hover:underline dark:text-accent-400">Anwenden</button>
            </div>
            <Swatches colors={p.colors} />
          </div>
        ))}
      </div>
    </div>
  );
}
