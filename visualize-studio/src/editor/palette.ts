import { FabricImage, Textbox } from 'fabric';
import { tintStroked, type Editor } from './Editor';
import { byLightness, contrastRatio, extractPalette } from './color';

/**
 * Wendet eine Farbpalette auf das ganze Design an:
 * hellste Farbe = Hintergrund, Texte bekommen die Farbe mit dem besten Kontrast,
 * Formen werden reihum mit den übrigen Farben gefüllt.
 */
export function applyPaletteToDesign(editor: Editor, palette: string[]) {
  if (palette.length < 2) return;
  const sorted = byLightness(palette);
  const bg = sorted[0];
  const accents = sorted.slice(1, -1).length ? sorted.slice(1, -1) : [sorted[sorted.length - 1]];
  const hasBgImage = editor.canvas.getObjects().some((o) => o.vsMeta?.isBackground);
  if (!hasBgImage) editor.canvas.backgroundColor = bg;
  let i = 0;
  editor.canvas.getObjects().forEach((o) => {
    const kind = o.vsMeta?.kind;
    if (o instanceof Textbox) {
      if (o.vsMeta?.gradient) return;
      const behind = hasBgImage ? editor.sampleBehind(o) : bg;
      const best = [...palette].sort((a, b) => contrastRatio(b, behind) - contrastRatio(a, behind))[0];
      o.set({ fill: best });
    } else if (kind === 'shape') {
      o.set({ fill: accents[i++ % accents.length] });
    } else if (kind === 'icon' || kind === 'line') {
      tintStroked(o, accents[i++ % accents.length]);
    } else if (kind === 'overlay') {
      o.set({ fill: sorted[sorted.length - 1] });
    }
  });
  editor.canvas.requestRenderAll();
  editor.commit();
}

/** Palette aus dem gewählten Bild oder – ohne Auswahl – dem ersten Bild im Design. */
export function paletteFromDesignImage(editor: Editor): string[] | null {
  const sel = editor.active;
  const img = sel instanceof FabricImage ? sel : editor.canvas.getObjects().find((o): o is FabricImage => o instanceof FabricImage);
  if (!img) return null;
  return extractPalette(img.getElement() as HTMLImageElement, 6);
}
