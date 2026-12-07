import { useState } from 'react';
import { Eye, EyeOff, GripVertical, Image as ImageIcon, Lock, Shapes, Square, Star, Type, Unlock, Minus } from 'lucide-react';
import type { FabricObject } from 'fabric';
import { useEditor } from '../../editor/context';
import { PanelTitle, cx } from '../ui';

const ICONS = { text: Type, image: ImageIcon, shape: Shapes, icon: Star, overlay: Square, line: Minus } as const;

export function LayersPanel() {
  const editor = useEditor();
  const objs = editor.canvas.getObjects();
  const list = [...objs].reverse(); // oberste Ebene zuerst
  const active = new Set(editor.activeObjects);
  const [drag, setDrag] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  const label = (o: FabricObject) => {
    const n = o.vsMeta?.name || 'Element';
    if (o.vsMeta?.kind === 'text') {
      const t = (o as unknown as { text?: string }).text ?? '';
      return t.length ? t.slice(0, 28) : n;
    }
    return n;
  };

  return (
    <div className="pb-6">
      <PanelTitle sub="Ziehen zum Umsortieren. Oben = vorne.">Ebenen</PanelTitle>
      {!list.length && <p className="px-4 text-xs text-zinc-500">Noch keine Elemente.</p>}
      <ul className="space-y-0.5 px-2">
        {list.map((o, i) => {
          const Icon = ICONS[o.vsMeta?.kind ?? 'shape'] ?? Shapes;
          const realIndex = objs.length - 1 - i;
          return (
            <li
              key={o.vsId ?? i}
              draggable
              onDragStart={() => setDrag(realIndex)}
              onDragOver={(e) => { e.preventDefault(); setOverIdx(i); }}
              onDragEnd={() => { setDrag(null); setOverIdx(null); }}
              onDrop={(e) => { e.preventDefault(); if (drag !== null) editor.moveLayer(objs[drag], realIndex); setDrag(null); setOverIdx(null); }}
              onClick={() => { if (o.selectable !== false) editor.select(o); }}
              className={cx(
                'group flex h-9 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm transition-colors',
                active.has(o) ? 'bg-accent-50 text-accent-700 dark:bg-accent-500/15 dark:text-accent-300' : 'hover:bg-zinc-100 dark:hover:bg-zinc-900',
                overIdx === i && drag !== null && 'ring-2 ring-accent-400',
                !o.visible && 'opacity-50',
              )}
            >
              <GripVertical size={13} className="shrink-0 text-zinc-300 dark:text-zinc-600" />
              {o.vsMeta?.kind === 'image' && 'getSrc' in o ? (
                <img src={(o as unknown as { getSrc: () => string }).getSrc()} alt="" className="h-6 w-6 shrink-0 rounded object-cover" />
              ) : (
                <Icon size={15} className="shrink-0 text-zinc-500" />
              )}
              <span className="flex-1 truncate">{label(o)}</span>
              <button onClick={(e) => { e.stopPropagation(); editor.toggleLock(o); }} title={o.vsMeta?.locked ? 'Entsperren' : 'Sperren'} className={cx('rounded p-1 text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200', !o.vsMeta?.locked && 'opacity-0 group-hover:opacity-100')}>
                {o.vsMeta?.locked ? <Lock size={13} /> : <Unlock size={13} />}
              </button>
              <button onClick={(e) => { e.stopPropagation(); editor.toggleVisible(o); }} title={o.visible ? 'Ausblenden' : 'Einblenden'} className={cx('rounded p-1 text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200', o.visible && 'opacity-0 group-hover:opacity-100')}>
                {o.visible ? <Eye size={13} /> : <EyeOff size={13} />}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
