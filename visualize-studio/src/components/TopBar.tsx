import { useState } from 'react';
import { Download, Grid3x3, Magnet, Maximize, Minus, Moon, Plus, Redo2, Save, Sun, Undo2 } from 'lucide-react';
import { useEditor } from '../editor/context';
import { FORMATS, formatLabel } from '../editor/formats';
import { Button, IconButton, cx } from './ui';

export function TopBar({ dark, onToggleTheme, onExport, onSave, saving }: {
  dark: boolean; onToggleTheme: () => void; onExport: () => void; onSave: () => void; saving: boolean;
}) {
  const editor = useEditor();
  const [formatOpen, setFormatOpen] = useState(false);
  const [custom, setCustom] = useState({ w: 1200, h: 800 });

  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center gap-2 border-b border-zinc-200/80 bg-white px-3 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="flex items-center gap-2 pr-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-500 text-white shadow-sm shadow-accent-500/30">
          <svg viewBox="0 0 32 32" width="20" height="20"><circle cx="12" cy="13" r="5" fill="currentColor" /><rect x="15" y="15" width="11" height="11" rx="2" fill="currentColor" opacity=".7" /></svg>
        </div>
        <span className="hidden whitespace-nowrap text-sm font-semibold tracking-tight xl:inline">Visualize Studio</span>
      </div>

      <div className="mx-1 h-6 w-px bg-zinc-200 dark:bg-zinc-800" />

      <input
        value={editor.name}
        onChange={(e) => { editor.name = e.target.value; editor.emit(); }}
        className="h-8 w-40 rounded-lg bg-transparent px-2 text-sm font-medium outline-none hover:bg-zinc-100 focus:bg-zinc-100 xl:w-56 dark:hover:bg-zinc-900 dark:focus:bg-zinc-900"
        aria-label="Name des Designs"
      />

      <div className="relative">
        <button onClick={() => setFormatOpen(!formatOpen)} className="h-8 whitespace-nowrap rounded-lg px-2 text-xs text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900">
          <span className="hidden lg:inline">{formatLabel(editor.width, editor.height)} · </span>{editor.width}×{editor.height}
        </button>
        {formatOpen && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setFormatOpen(false)} />
            <div className="animate-pop absolute top-10 left-0 z-20 w-72 rounded-xl border border-zinc-200 bg-white p-2 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
              {FORMATS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => { editor.setFormat(f.width, f.height); setFormatOpen(false); }}
                  className={cx('flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800', f.width === editor.width && f.height === editor.height && 'bg-accent-50 dark:bg-accent-500/10')}
                >
                  <span className="flex h-8 w-8 items-center justify-center">
                    <span className="rounded-[3px] border-2 border-zinc-400" style={{ width: (f.width / Math.max(f.width, f.height)) * 26, height: (f.height / Math.max(f.width, f.height)) * 26 }} />
                  </span>
                  <span className="flex-1">{f.label}</span>
                  <span className="text-xs text-zinc-400 tabular-nums">{f.width}×{f.height}</span>
                </button>
              ))}
              <div className="mt-1 border-t border-zinc-100 px-2 pt-2 dark:border-zinc-800">
                <div className="mb-1.5 text-xs font-medium text-zinc-500">Eigene Größe (px)</div>
                <div className="flex items-center gap-1.5">
                  <input type="number" min={50} max={8000} value={custom.w} onChange={(e) => setCustom({ ...custom, w: +e.target.value })} className="h-8 w-20 rounded-lg border border-zinc-200 bg-transparent px-2 text-xs dark:border-zinc-700" />
                  <span className="text-xs text-zinc-400">×</span>
                  <input type="number" min={50} max={8000} value={custom.h} onChange={(e) => setCustom({ ...custom, h: +e.target.value })} className="h-8 w-20 rounded-lg border border-zinc-200 bg-transparent px-2 text-xs dark:border-zinc-700" />
                  <Button size="sm" variant="primary" onClick={() => {
                    const w = Math.max(50, Math.min(8000, custom.w || 0)), h = Math.max(50, Math.min(8000, custom.h || 0));
                    editor.setFormat(w, h); setFormatOpen(false);
                  }}>OK</Button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-0.5">
        <IconButton title="Rückgängig (Strg+Z)" disabled={!editor.canUndo} onClick={() => editor.undo()}><Undo2 size={17} /></IconButton>
        <IconButton title="Wiederherstellen (Strg+Y)" disabled={!editor.canRedo} onClick={() => editor.redo()}><Redo2 size={17} /></IconButton>
      </div>

      <div className="mx-1 h-6 w-px bg-zinc-200 dark:bg-zinc-800" />

      <div className="hidden items-center gap-0.5 md:flex">
        <IconButton title="Verkleinern" onClick={() => { editor.autoFit = false; editor.setZoom(editor.zoom / 1.2); }}><Minus size={16} /></IconButton>
        <button onClick={() => { editor.autoFit = false; editor.setZoom(1); }} title="100 %" className="h-8 w-12 rounded-lg text-xs tabular-nums text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900">
          {Math.round(editor.zoom * 100)}%
        </button>
        <IconButton title="Vergrößern" onClick={() => { editor.autoFit = false; editor.setZoom(editor.zoom * 1.2); }}><Plus size={16} /></IconButton>
        <IconButton title="Einpassen" onClick={() => editor.requestFit?.()}><Maximize size={15} /></IconButton>
        <IconButton title="Raster anzeigen" active={editor.showGrid} onClick={() => { editor.showGrid = !editor.showGrid; editor.emit(); }}><Grid3x3 size={16} /></IconButton>
        <IconButton title="Hilfslinien / Einrasten" active={editor.snapEnabled} onClick={() => { editor.snapEnabled = !editor.snapEnabled; editor.emit(); }}><Magnet size={16} /></IconButton>
      </div>

      <div className="mx-1 hidden h-6 w-px bg-zinc-200 md:block dark:bg-zinc-800" />

      <IconButton title={dark ? 'Hellmodus' : 'Dunkelmodus'} onClick={onToggleTheme}>{dark ? <Sun size={16} /> : <Moon size={16} />}</IconButton>
      <Button variant="ghost" onClick={onSave} disabled={saving} title="Speichern (Strg+S)"><Save size={16} /> <span className="hidden sm:inline">Speichern</span></Button>
      <Button variant="primary" onClick={onExport}><Download size={16} /> Exportieren</Button>
    </header>
  );
}
