import { useEffect, useState } from 'react';
import { FilePlus2, Trash2 } from 'lucide-react';
import { useEditor, useToast } from '../../editor/context';
import { deleteProject, listProjects, openProject, saveCurrent } from '../../editor/projects';
import type { StoredItem } from '../../editor/storage';
import { Button, PanelTitle, cx } from '../ui';

export function ProjectsPanel() {
  const editor = useEditor();
  const toast = useToast();
  const [items, setItems] = useState<StoredItem[] | null>(null);
  const refresh = () => listProjects().then(setItems);
  useEffect(() => { refresh(); }, []);

  return (
    <div className="pb-6">
      <PanelTitle sub="Projekte werden nur in diesem Browser gespeichert.">Projekte</PanelTitle>
      <div className="flex gap-2 px-4">
        <Button variant="primary" className="flex-1" onClick={async () => { await saveCurrent(editor); toast('Gespeichert', 'success'); refresh(); }}>Speichern</Button>
        <Button className="flex-1" onClick={async () => { await saveCurrent(editor); await editor.newDesign(editor.width, editor.height); refresh(); }}>
          <FilePlus2 size={15} /> Neu
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 pt-4">
        {items?.map((p) => (
          <div key={p.id} className={cx('group relative overflow-hidden rounded-xl border bg-white transition-all hover:shadow-md dark:bg-zinc-900', p.id === editor.projectId ? 'border-accent-400' : 'border-zinc-200 dark:border-zinc-800')}>
            <button className="block w-full" onClick={async () => {
              if (p.id !== editor.projectId) await saveCurrent(editor);
              await openProject(editor, p.id);
            }}>
              <div className="checker flex aspect-square items-center justify-center overflow-hidden">
                <img src={p.thumbnail} alt="" className="max-h-full max-w-full object-contain" />
              </div>
              <div className="px-2 py-1.5 text-left">
                <div className="truncate text-xs font-medium">{p.name}</div>
                <div className="text-[10px] text-zinc-400">{new Date(p.updated).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}</div>
              </div>
            </button>
            <button
              title="Löschen"
              onClick={async () => { if (confirm(`„${p.name}“ wirklich löschen?`)) { await deleteProject(p.id); refresh(); } }}
              className="absolute top-1.5 right-1.5 rounded-md bg-white/90 p-1 text-zinc-500 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 hover:text-red-600 dark:bg-zinc-800/90"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
      </div>
      {items && !items.length && <p className="px-4 pt-2 text-xs text-zinc-500">Noch keine gespeicherten Projekte.</p>}
    </div>
  );
}
