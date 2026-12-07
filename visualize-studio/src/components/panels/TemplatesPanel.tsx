import { useEffect, useState } from 'react';
import { BookmarkPlus, Trash2 } from 'lucide-react';
import { useEditor, useToast } from '../../editor/context';
import { BUILTIN_TEMPLATES, applySpec, renderSpecPreview } from '../../editor/spec';
import { saveAsTemplate } from '../../editor/projects';
import { deleteTemplate, listTemplates, type StoredItem } from '../../editor/storage';
import { Button, PanelTitle, Spinner, TextInput } from '../ui';

const previewCache = new Map<string, string>();

export function TemplatesPanel() {
  const editor = useEditor();
  const toast = useToast();
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [own, setOwn] = useState<StoredItem[]>([]);
  const [name, setName] = useState('');
  const key = `${editor.width}x${editor.height}`;

  useEffect(() => {
    let alive = true;
    (async () => {
      for (const t of BUILTIN_TEMPLATES) {
        const k = `${key}:${t.name}`;
        const url = previewCache.get(k) ?? await renderSpecPreview(t, editor.width, editor.height, undefined, 240);
        previewCache.set(k, url);
        if (alive) setPreviews((p) => ({ ...p, [t.name]: url }));
      }
    })();
    listTemplates().then(setOwn);
    return () => { alive = false; };
  }, [key, editor.width, editor.height]);

  const ratio = editor.width / editor.height;

  return (
    <div className="pb-6">
      <PanelTitle sub="Vorlagen passen sich an das gewählte Format an.">Vorlagen</PanelTitle>

      <div className="px-4 pb-4">
        <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900">
          <div className="mb-2 text-xs font-medium">Aktuelles Design als Vorlage speichern</div>
          <div className="flex gap-2">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Name der Vorlage" className="h-8 text-xs" />
            <Button size="sm" variant="primary" className="h-8" onClick={async () => {
              const item = await saveAsTemplate(editor, name.trim() || editor.name);
              setOwn((o) => [item, ...o]);
              setName('');
              toast('Vorlage gespeichert', 'success');
            }}><BookmarkPlus size={14} /></Button>
          </div>
        </div>
      </div>

      {own.length > 0 && (
        <>
          <div className="px-4 pb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Meine Vorlagen</div>
          <div className="grid grid-cols-2 gap-2 px-4 pb-4">
            {own.map((t) => (
              <div key={t.id} className="group relative">
                <button
                  onClick={async () => { await editor.load({ ...t.data, name: editor.name }, editor.projectId); editor.requestFit?.(); }}
                  className="checker block w-full overflow-hidden rounded-xl ring-1 ring-zinc-200 transition-all hover:-translate-y-0.5 hover:shadow-md dark:ring-zinc-800"
                  style={{ aspectRatio: `${t.data.width}/${t.data.height}` }}
                >
                  <img src={t.thumbnail} alt={t.name} className="h-full w-full object-cover" />
                </button>
                <div className="mt-1 truncate text-[11px] text-zinc-500">{t.name}</div>
                <button onClick={async () => { await deleteTemplate(t.id); setOwn((o) => o.filter((x) => x.id !== t.id)); }} title="Löschen" className="absolute top-1.5 right-1.5 rounded-md bg-white/90 p-1 text-zinc-500 opacity-0 shadow-sm group-hover:opacity-100 hover:text-red-600 dark:bg-zinc-800">
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="px-4 pb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Startvorlagen</div>
      <div className="grid grid-cols-2 gap-2 px-4">
        {BUILTIN_TEMPLATES.map((t) => (
          <div key={t.name}>
            <button
              onClick={async () => {
                const img = editor.canvas.getObjects().find((o) => o.vsMeta?.kind === 'image') as unknown as { getSrc?: () => string } | undefined;
                await applySpec(editor, t, img?.getSrc?.());
              }}
              className="flex w-full items-center justify-center overflow-hidden rounded-xl bg-zinc-100 ring-1 ring-zinc-200 transition-all hover:-translate-y-0.5 hover:shadow-md dark:bg-zinc-900 dark:ring-zinc-800"
              style={{ aspectRatio: String(ratio) }}
            >
              {previews[t.name] ? <img src={previews[t.name]} alt={t.name} className="h-full w-full object-cover" /> : <Spinner />}
            </button>
            <div className="mt-1 text-[11px] text-zinc-500">{t.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
