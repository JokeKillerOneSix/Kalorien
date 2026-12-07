import { createContext, useContext, useEffect, useReducer } from 'react';
import type { Editor } from './Editor';

export const EditorContext = createContext<Editor | null>(null);

/** Liefert den Editor und rendert neu, sobald sich etwas ändert. */
export function useEditor(): Editor {
  const editor = useContext(EditorContext);
  const [, force] = useReducer((x: number) => x + 1, 0);
  useEffect(() => editor?.subscribe(force), [editor]);
  if (!editor) throw new Error('Editor fehlt');
  return editor;
}

export interface Toast { id: number; text: string; kind: 'info' | 'error' | 'success' }

type ToastFn = (text: string, kind?: Toast['kind']) => void;
export const ToastContext = createContext<ToastFn>(() => {});
export const useToast = () => useContext(ToastContext);
