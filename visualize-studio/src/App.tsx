import { useCallback, useEffect, useRef, useState } from 'react';
import { Textbox } from 'fabric';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';
import type { Editor } from './editor/Editor';
import { EditorContext, ToastContext, type Toast } from './editor/context';
import { CanvasStage } from './components/CanvasStage';
import { TopBar } from './components/TopBar';
import { LeftPanel, type PanelId } from './components/LeftPanel';
import { PropertiesPanel } from './components/PropertiesPanel';
import { ExportDialog } from './components/ExportDialog';
import { openProject, saveCurrent } from './editor/projects';
import { getLastProjectId } from './editor/storage';
import { BUILTIN_TEMPLATES, applySpec } from './editor/spec';
import { ACCEPTED_IMAGES, readImageFile } from './editor/files';
import { cx } from './components/ui';

export default function App() {
  const [editor, setEditor] = useState<Editor | null>(null);
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  const [panel, setPanel] = useState<PanelId | null>('templates');
  const [exportOpen, setExportOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const autosave = useRef<number>();

  const toast = useCallback((text: string, kind: Toast['kind'] = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 6000 : 2800);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('vs-theme', dark ? 'dark' : 'light');
  }, [dark]);

  // Start: letztes Projekt öffnen oder mit einer Vorlage beginnen
  useEffect(() => {
    if (!editor) return;
    (async () => {
      const last = getLastProjectId();
      const ok = last ? await openProject(editor, last).catch(() => false) : false;
      if (!ok) {
        await applySpec(editor, BUILTIN_TEMPLATES.find((t) => t.name === 'Ankündigung')!);
        editor.name = 'Mein erstes Design';
        editor.emit();
      }
      // automatisch speichern, kurz nachdem sich etwas geändert hat
      editor.onChange = () => {
        window.clearTimeout(autosave.current);
        autosave.current = window.setTimeout(() => saveCurrent(editor).catch(() => {}), 1500);
      };
    })();
  }, [editor]);

  const save = useCallback(async () => {
    if (!editor) return;
    setSaving(true);
    try {
      await saveCurrent(editor);
      toast('Projekt gespeichert', 'success');
    } catch {
      toast('Speichern fehlgeschlagen – ist der Browser-Speicher voll?', 'error');
    } finally {
      setSaving(false);
    }
  }, [editor, toast]);

  // Tastenkürzel
  useEffect(() => {
    if (!editor) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable;
      const active = editor.active;
      const editingText = active instanceof Textbox && active.isEditing;
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === 's') { e.preventDefault(); save(); return; }
      if (typing || editingText) return;
      if (mod && key === 'z' && !e.shiftKey) { e.preventDefault(); editor.undo(); }
      else if (mod && (key === 'y' || (key === 'z' && e.shiftKey))) { e.preventDefault(); editor.redo(); }
      else if (mod && key === 'd') { e.preventDefault(); editor.duplicate(); }
      else if (mod && key === 'c') { editor.copy(); }
      else if (mod && key === 'v') { editor.pasteClipboard(); }
      else if (mod && key === 'a') { e.preventDefault(); selectAll(editor); }
      else if (key === 'delete' || key === 'backspace') { if (active) { e.preventDefault(); editor.deleteSelection(); } }
      else if (key === 'escape') { { editor.canvas.discardActiveObject(); editor.canvas.requestRenderAll(); } }
      else if (key.startsWith('arrow') && active) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        editor.nudge(key === 'arrowleft' ? -step : key === 'arrowright' ? step : 0, key === 'arrowup' ? -step : key === 'arrowdown' ? step : 0);
      }
    };
    // Bilder aus der Zwischenablage einfügen
    const onPaste = async (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []).filter((f) => ACCEPTED_IMAGES.includes(f.type));
      if (!files.length) return;
      e.preventDefault();
      for (const f of files) await editor.addImage(await readImageFile(f));
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('paste', onPaste);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('paste', onPaste); };
  }, [editor, save]);

  return (
    <ToastContext.Provider value={toast}>
      <div className="flex h-full flex-col">
        {editor ? (
          <EditorContext.Provider value={editor}>
            <TopBar dark={dark} onToggleTheme={() => setDark(!dark)} onExport={() => setExportOpen(true)} onSave={save} saving={saving} />
          </EditorContext.Provider>
        ) : <div className="h-14 border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950" />}
        <div className="relative flex min-h-0 flex-1">
          {editor && (
            <EditorContext.Provider value={editor}>
              <LeftPanel open={panel} onOpen={setPanel} />
            </EditorContext.Provider>
          )}
          <CanvasStage editor={editor} onReady={setEditor} />
          {editor && (
            <EditorContext.Provider value={editor}>
              <div className="hidden md:flex"><PropertiesPanel /></div>
            </EditorContext.Provider>
          )}
        </div>
        {editor && exportOpen && (
          <EditorContext.Provider value={editor}>
            <ExportDialog onClose={() => setExportOpen(false)} />
          </EditorContext.Provider>
        )}
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2">
          {toasts.map((t) => (
            <div key={t.id} className={cx('animate-in pointer-events-auto flex max-w-md items-start gap-2 rounded-xl px-3.5 py-2.5 text-sm shadow-lg', t.kind === 'error' ? 'bg-red-600 text-white' : 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900')}>
              {t.kind === 'success' ? <CheckCircle2 size={17} className="mt-px shrink-0 text-emerald-400 dark:text-emerald-600" /> : t.kind === 'error' ? <AlertCircle size={17} className="mt-px shrink-0" /> : <Info size={17} className="mt-px shrink-0" />}
              <span>{t.text}</span>
            </div>
          ))}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

function selectAll(editor: Editor) {
  import('fabric').then(({ ActiveSelection }) => {
    const objs = editor.canvas.getObjects().filter((o) => o.selectable !== false && o.visible && !o.vsMeta?.isBackground);
    if (!objs.length) return;
    editor.canvas.discardActiveObject();
    editor.canvas.setActiveObject(new ActiveSelection(objs, { canvas: editor.canvas }));
    editor.canvas.requestRenderAll();
    editor.emit();
  });
}
