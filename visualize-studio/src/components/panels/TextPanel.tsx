import { useEffect } from 'react';
import { useEditor } from '../../editor/context';
import { TEXT_COMBOS, addTextCombo } from '../../editor/spec';
import { loadFontPreview } from '../../editor/fonts';
import { PanelTitle } from '../ui';

export function TextPanel() {
  const editor = useEditor();
  const unit = Math.min(editor.width, editor.height) / 1000;

  useEffect(() => {
    TEXT_COMBOS.forEach((c) => {
      // komplette Schrift laden, damit die Vorschau stimmt
      const fam = (f: string) => encodeURIComponent(f).replace(/%20/g, '+');
      [c.heading, c.sub].forEach((t) => {
        const id = `combo-${t.font}`;
        if (document.getElementById(id)) return;
        const l = document.createElement('link');
        l.id = id; l.rel = 'stylesheet';
        l.href = `https://fonts.googleapis.com/css2?family=${fam(t.font)}:wght@${t.weight}&display=swap`;
        document.head.appendChild(l);
      });
    });
    ['Inter'].forEach(loadFontPreview);
  }, []);

  return (
    <div>
      <PanelTitle sub="Klicke zum Einfügen, doppelklicke auf der Fläche zum Bearbeiten.">Text</PanelTitle>
      <div className="space-y-2 px-4">
        <button onClick={() => editor.addText({ text: 'Überschrift', fontSize: 110 * unit, fontWeight: 800, width: 800 * unit })} className="block w-full rounded-xl bg-zinc-100 px-4 py-3 text-left text-2xl font-extrabold tracking-tight transition-colors hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800">
          Überschrift
        </button>
        <button onClick={() => editor.addText({ text: 'Zwischenüberschrift', fontSize: 64 * unit, fontWeight: 600, width: 760 * unit })} className="block w-full rounded-xl bg-zinc-100 px-4 py-2.5 text-left text-lg font-semibold transition-colors hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800">
          Zwischenüberschrift
        </button>
        <button onClick={() => editor.addText({ text: 'Fließtext für Beschreibungen und längere Inhalte.', fontSize: 34 * unit, fontWeight: 400, width: 700 * unit, lineHeight: 1.4, textAlign: 'left' })} className="block w-full rounded-xl bg-zinc-100 px-4 py-2.5 text-left text-sm transition-colors hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800">
          Fließtext
        </button>
      </div>

      <div className="px-4 pt-5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Passende Kombinationen</div>
      <div className="grid grid-cols-2 gap-2 px-4 pb-6">
        {TEXT_COMBOS.map((c) => (
          <button
            key={c.id}
            onClick={() => addTextCombo(editor, c)}
            className="group flex aspect-[4/3] flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-zinc-200 bg-white p-2 text-center transition-all hover:-translate-y-0.5 hover:border-accent-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-accent-500/60"
            title={c.label}
          >
            <span className="line-clamp-2 max-w-full break-words leading-none" style={{ fontFamily: `"${c.heading.font}"`, fontWeight: c.heading.weight, fontSize: Math.min(22, c.heading.size / 5), letterSpacing: (c.heading.spacing ?? 0) / 1000 + 'em' }}>
              {c.heading.text}
            </span>
            <span className="line-clamp-1 text-zinc-500 dark:text-zinc-400" style={{ fontFamily: `"${c.sub.font}"`, fontWeight: c.sub.weight, fontSize: 9, letterSpacing: (c.sub.spacing ?? 0) / 1000 + 'em' }}>
              {c.sub.text}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
