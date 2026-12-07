import { useRef, useState } from 'react';
import { ImagePlus, Upload } from 'lucide-react';
import { useEditor, useToast } from '../../editor/context';
import { ACCEPTED_IMAGES, readImageFile } from '../../editor/files';
import { PanelTitle, cx } from '../ui';

// Uploads dieser Sitzung (bleiben erhalten, solange die Seite offen ist)
const uploads: string[] = [];

export function ImagesPanel() {
  const editor = useEditor();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [, force] = useState(0);
  const [over, setOver] = useState(false);

  const handle = async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => ACCEPTED_IMAGES.includes(f.type));
    if (!list.length) { toast('Bitte JPG, PNG, WebP oder SVG verwenden.', 'error'); return; }
    for (const f of list) {
      const url = await readImageFile(f);
      uploads.unshift(url);
      await editor.addImage(url);
    }
    force((x) => x + 1);
  };

  return (
    <div>
      <PanelTitle sub="JPG, PNG, WebP oder SVG – auch direkt auf die Fläche ziehen.">Bilder</PanelTitle>
      <div className="px-4">
        <button
          onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setOver(false); handle(e.dataTransfer.files); }}
          className={cx(
            'flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-sm transition-colors',
            over ? 'border-accent-400 bg-accent-50 text-accent-600 dark:bg-accent-500/10' : 'border-zinc-200 text-zinc-500 hover:border-accent-300 hover:text-accent-600 dark:border-zinc-700 dark:text-zinc-400',
          )}
        >
          <Upload size={22} />
          <span className="font-medium">Bilder hochladen</span>
          <span className="text-xs opacity-70">oder hierher ziehen</span>
        </button>
        <input ref={input} type="file" accept={ACCEPTED_IMAGES.join(',')} multiple hidden onChange={(e) => { if (e.target.files) handle(e.target.files); e.target.value = ''; }} />
      </div>

      {uploads.length > 0 && (
        <>
          <div className="px-4 pt-5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Hochgeladen</div>
          <div className="grid grid-cols-2 gap-2 px-4 pb-6">
            {uploads.map((u, i) => (
              <button key={i} onClick={() => editor.addImage(u)} className="checker group relative aspect-square overflow-hidden rounded-lg ring-1 ring-zinc-200 dark:ring-zinc-800">
                <img src={u} alt="" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                <span className="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition-all group-hover:bg-black/30 group-hover:opacity-100"><ImagePlus size={20} /></span>
              </button>
            ))}
          </div>
        </>
      )}
      <p className="px-4 py-4 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
        Tipp: Markiere ein Bild, um es rechts zuzuschneiden, zu maskieren, mit Filtern zu bearbeiten oder als Hintergrund zu setzen.
      </p>
    </div>
  );
}
