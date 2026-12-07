// Im Browser gespeicherte Einstellungen, die die Konfigurationsdatei überschreiben.

export type SettingKey =
  | 'imageProvider' | 'imageKey'
  | 'bgProvider' | 'bgKey'
  | 'layoutProvider' | 'layoutKey'
  | 'googleFontsKey';

const STORAGE_KEY = 'vs-settings';

function readAll(): Partial<Record<SettingKey, string>> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

export function getSetting(key: SettingKey): string {
  return readAll()[key] ?? '';
}

export function setSetting(key: SettingKey, value: string) {
  const all = readAll();
  if (value) all[key] = value;
  else delete all[key];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}
