import { useState } from 'react';
import { useEditor } from '../../editor/context';
import { ICON_LIST } from '../../editor/icons';
import { ColorField, PanelTitle } from '../ui';

const SHAPES: { type: Parameters<ReturnType<typeof useEditor>['addShape']>[0]; label: string; svg: string }[] = [
  { type: 'rect', label: 'Rechteck', svg: '<rect x="4" y="4" width="32" height="32" />' },
  { type: 'rounded', label: 'Abgerundet', svg: '<rect x="4" y="4" width="32" height="32" rx="8" />' },
  { type: 'circle', label: 'Kreis', svg: '<circle cx="20" cy="20" r="16" />' },
  { type: 'triangle', label: 'Dreieck', svg: '<path d="M20 5 L36 34 L4 34 Z" />' },
  { type: 'star', label: 'Stern', svg: '<path d="M20 3 l4.9 10.6 11.6 1.3 -8.6 7.9 2.4 11.4 -10.3 -5.9 -10.3 5.9 2.4 -11.4 -8.6 -7.9 11.6 -1.3 Z" />' },
  { type: 'hexagon', label: 'Sechseck', svg: '<path d="M20 3 L35 11.5 L35 28.5 L20 37 L5 28.5 L5 11.5 Z" />' },
  { type: 'blob', label: 'Blob', svg: '<path transform="scale(.12) translate(18 30)" d="M 152 18 C 214 6 286 44 300 110 C 314 176 288 232 236 272 C 184 312 112 316 64 280 C 16 244 -8 182 8 124 C 24 66 90 30 152 18 Z" />' },
];

export function ElementsPanel() {
  const editor = useEditor();
  const [color, setColor] = useState('#5b5bf6');

  return (
    <div className="pb-6">
      <PanelTitle sub="Formen, Linien und Symbole als Gestaltungselemente.">Formen & Symbole</PanelTitle>
      <div className="px-4 pb-3"><ColorField label="Farbe" value={color} onChange={setColor} /></div>

      <div className="px-4 pt-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Formen</div>
      <div className="grid grid-cols-4 gap-2 px-4">
        {SHAPES.map((s) => (
          <button key={s.type} title={s.label} onClick={() => editor.addShape(s.type, color)} className="flex aspect-square items-center justify-center rounded-xl bg-zinc-100 transition-all hover:-translate-y-0.5 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800">
            <svg viewBox="0 0 40 40" width="30" height="30" fill={color} dangerouslySetInnerHTML={{ __html: s.svg }} />
          </button>
        ))}
      </div>

      <div className="px-4 pt-5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Linien</div>
      <div className="grid grid-cols-4 gap-2 px-4">
        <button title="Linie" onClick={() => editor.addShape('line')} className="flex aspect-square items-center justify-center rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800">
          <svg viewBox="0 0 40 40" width="30" height="30" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><line x1="5" y1="20" x2="35" y2="20" /></svg>
        </button>
        <button title="Pfeil" onClick={() => editor.addShape('arrow')} className="flex aspect-square items-center justify-center rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800">
          <svg viewBox="0 0 40 40" width="30" height="30" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M5 20 H35 M27 13 L35 20 L27 27" /></svg>
        </button>
      </div>

      <div className="px-4 pt-5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Symbole</div>
      <div className="grid grid-cols-5 gap-1.5 px-4">
        {ICON_LIST.map((ic) => (
          <button key={ic.label} title={ic.label} onClick={() => editor.addIcon(ic.svg, ic.label, color)} className="flex aspect-square items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900">
            <span className="h-6 w-6" dangerouslySetInnerHTML={{ __html: ic.preview('currentColor') }} />
          </button>
        ))}
      </div>
    </div>
  );
}
