import { createStore, del, get, keys, set } from 'idb-keyval';
import type { ProjectData } from './Editor';

// Projekte und Vorlagen liegen in IndexedDB (genug Platz auch für Bilder).
const projects = createStore('visualize-studio', 'projects');
const templates = createStore('visualize-studio-templates', 'templates');

export interface StoredItem {
  id: string;
  name: string;
  updated: number;
  thumbnail: string;
  data: ProjectData;
}

async function list(store: ReturnType<typeof createStore>): Promise<StoredItem[]> {
  const ks = await keys(store);
  const items = await Promise.all(ks.map((k) => get<StoredItem>(k, store)));
  return items.filter((x): x is StoredItem => !!x).sort((a, b) => b.updated - a.updated);
}

export const listProjects = () => list(projects);
export const saveProject = (item: StoredItem) => set(item.id, item, projects);
export const loadProject = (id: string) => get<StoredItem>(id, projects);
export const deleteProject = (id: string) => del(id, projects);

export const listTemplates = () => list(templates);
export const saveTemplate = (item: StoredItem) => set(item.id, item, templates);
export const deleteTemplate = (id: string) => del(id, templates);

const LAST_KEY = 'vs-last-project';
export const getLastProjectId = () => localStorage.getItem(LAST_KEY);
export const setLastProjectId = (id: string) => localStorage.setItem(LAST_KEY, id);
