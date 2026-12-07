import type { Editor } from './Editor';
import { deleteProject, listProjects, loadProject, saveProject, saveTemplate, setLastProjectId, type StoredItem } from './storage';

export async function saveCurrent(editor: Editor) {
  const thumbnail = editor.thumbnail();
  const item: StoredItem = { id: editor.projectId, name: editor.name, updated: Date.now(), thumbnail, data: editor.serialize() };
  await saveProject(item);
  setLastProjectId(editor.projectId);
  return item;
}

export async function openProject(editor: Editor, id: string) {
  const item = await loadProject(id);
  if (!item) return false;
  await editor.load(item.data, item.id);
  editor.requestFit?.();
  setLastProjectId(item.id);
  return true;
}

export async function saveAsTemplate(editor: Editor, name: string) {
  const item: StoredItem = {
    id: crypto.randomUUID?.() ?? String(Date.now()),
    name,
    updated: Date.now(),
    thumbnail: editor.thumbnail(),
    data: { ...editor.serialize(), name },
  };
  await saveTemplate(item);
  return item;
}

export { listProjects, deleteProject };
