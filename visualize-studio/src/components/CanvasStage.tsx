import { useEffect, useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { Editor } from '../editor/Editor';
import { ACCEPTED_IMAGES, readImageFile } from '../editor/files';
import { useToast } from '../editor/context';

export function CanvasStage({ editor, onReady }: { editor: Editor | null; onReady: (e: Editor) => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [, force] = useState(0);
  const toast = useToast();

  // Editor einmalig anlegen
  useEffect(() => {
    const el = document.createElement('canvas');
    holder.current!.appendChild(el);
    const ed = new Editor(el);
    onReady(ed);
    const fit = () => {
      const a = area.current;
      if (a) ed.zoomToFit(a.clientWidth, a.clientHeight);
    };
    // Solange nicht manuell gezoomt wurde, passt sich die Fläche der Fenstergröße an
    const ro = new ResizeObserver(() => { if (ed.autoFit) fit(); });
    ro.observe(area.current!);
    ed.requestFit = () => { ed.autoFit = true; fit(); };
    return () => { ro.disconnect(); ed.dispose(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => editor?.subscribe(() => force((x) => x + 1)), [editor]);

  // Strg + Mausrad zoomt
  useEffect(() => {
    const a = area.current;
    if (!a || !editor) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      editor.autoFit = false;
      editor.setZoom(editor.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08));
    };
    a.addEventListener('wheel', onWheel, { passive: false });
    return () => a.removeEventListener('wheel', onWheel);
  }, [editor]);

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (!editor) return;
    const files = Array.from(e.dataTransfer.files).filter((f) => ACCEPTED_IMAGES.includes(f.type));
    if (!files.length) {
      toast('Bitte JPG, PNG, WebP oder SVG verwenden.', 'error');
      return;
    }
    for (const f of files) editor.addImage(await readImageFile(f));
  };

  const w = editor ? Math.round(editor.width * editor.zoom) : 0;
  const h = editor ? Math.round(editor.height * editor.zoom) : 0;
  const grid = editor?.showGrid ? editor.gridSize * editor.zoom : 0;

  return (
    <div
      ref={area}
      className="scroll-thin relative flex-1 overflow-auto bg-zinc-100 dark:bg-zinc-900/60"
      onDragOver={(e) => { e.preventDefault(); if (e.dataTransfer.types.includes('Files')) setDragging(true); }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false); }}
      onDrop={onDrop}
      onMouseDown={(e) => { if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.stage) { editor?.canvas.discardActiveObject(); editor?.canvas.requestRenderAll(); } }}
    >
      <div data-stage="1" className="flex min-h-full min-w-full items-center justify-center p-10" style={{ width: 'max-content', height: 'max-content' }}>
        <div className="relative shadow-[0_1px_3px_rgba(0,0,0,.08),0_12px_40px_-12px_rgba(0,0,0,.18)] dark:shadow-[0_12px_40px_-12px_rgba(0,0,0,.7)]" style={{ width: w || undefined, height: h || undefined }}>
          <div className="checker absolute inset-0" />
          <div ref={holder} className="relative" />
          {grid > 3 && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage: 'linear-gradient(to right, rgba(91,91,246,.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(91,91,246,.18) 1px, transparent 1px)',
                backgroundSize: `${grid}px ${grid}px`,
              }}
            />
          )}
        </div>
      </div>
      {dragging && (
        <div className="pointer-events-none absolute inset-3 z-10 flex items-center justify-center rounded-2xl border-2 border-dashed border-accent-400 bg-accent-50/70 backdrop-blur-sm dark:bg-accent-500/10">
          <div className="flex flex-col items-center gap-2 text-accent-600 dark:text-accent-400">
            <ImagePlus size={32} />
            <span className="text-sm font-medium">Bild hier ablegen</span>
          </div>
        </div>
      )}
    </div>
  );
}
