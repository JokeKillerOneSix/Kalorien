export interface DesignFormat {
  id: string;
  label: string;
  width: number;
  height: number;
}

export const FORMATS: DesignFormat[] = [
  { id: 'insta-post', label: 'Instagram-Post', width: 1080, height: 1080 },
  { id: 'insta-story', label: 'Story', width: 1080, height: 1920 },
  { id: 'a4', label: 'A4 (Hochformat)', width: 2480, height: 3508 },
  { id: 'slide', label: '16:9-Folie', width: 1920, height: 1080 },
];

export function formatLabel(w: number, h: number) {
  const f = FORMATS.find((x) => x.width === w && x.height === h);
  return f ? f.label : `Eigene Größe (${w}×${h})`;
}
