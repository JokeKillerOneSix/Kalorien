import type { FabricObject } from 'fabric';
import type { Editor } from './Editor';

interface Guide { axis: 'x' | 'y'; pos: number }

/**
 * Hilfslinien zum Einrasten: Kanten und Mitten der Arbeitsfläche und
 * anderer Elemente, optional das Raster.
 */
export function setupSnapping(editor: Editor) {
  const c = editor.canvas;
  let guides: Guide[] = [];

  c.on('object:moving', (e) => {
    guides = [];
    const o = e.target as FabricObject;
    if (!editor.snapEnabled && !editor.showGrid) return;
    const threshold = 7 / editor.zoom;
    const r = o.getBoundingRect();
    const xs = [r.left, r.left + r.width / 2, r.left + r.width];
    const ys = [r.top, r.top + r.height / 2, r.top + r.height];

    const candX: number[] = [];
    const candY: number[] = [];
    if (editor.snapEnabled) {
      candX.push(0, editor.width / 2, editor.width);
      candY.push(0, editor.height / 2, editor.height);
      const moving = new Set(c.getActiveObjects());
      c.getObjects().forEach((other) => {
        if (other === o || moving.has(other) || !other.visible || other.vsMeta?.kind === 'overlay' || other.vsMeta?.isBackground) return;
        const b = other.getBoundingRect();
        candX.push(b.left, b.left + b.width / 2, b.left + b.width);
        candY.push(b.top, b.top + b.height / 2, b.top + b.height);
      });
    }
    if (editor.showGrid) {
      const g = editor.gridSize;
      xs.forEach((x) => candX.push(Math.round(x / g) * g));
      ys.forEach((y) => candY.push(Math.round(y / g) * g));
    }

    const best = (vals: number[], cands: number[]) => {
      let d = Infinity, pos = 0;
      vals.forEach((v) => cands.forEach((cv) => {
        const dd = cv - v;
        if (Math.abs(dd) < Math.abs(d)) { d = dd; pos = cv; }
      }));
      return Math.abs(d) <= threshold ? { d, pos } : null;
    };
    const bx = best(xs, candX);
    const by = best(ys, candY);
    if (bx) { o.set({ left: (o.left ?? 0) + bx.d }); guides.push({ axis: 'x', pos: bx.pos }); }
    if (by) { o.set({ top: (o.top ?? 0) + by.d }); guides.push({ axis: 'y', pos: by.pos }); }
    o.setCoords();
  });

  const clear = () => { if (guides.length) { guides = []; c.requestRenderAll(); } };
  c.on('mouse:up', clear);
  c.on('selection:cleared', clear);

  c.on('after:render', (e) => {
    const ctx = (e as unknown as { ctx: CanvasRenderingContext2D }).ctx;
    if (!guides.length || ctx !== c.getContext()) return;
    const z = editor.zoom;
    ctx.save();
    ctx.strokeStyle = '#ff3d81';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    guides.forEach((g) => {
      ctx.beginPath();
      if (g.axis === 'x') { ctx.moveTo(g.pos * z + 0.5, 0); ctx.lineTo(g.pos * z + 0.5, editor.height * z); }
      else { ctx.moveTo(0, g.pos * z + 0.5); ctx.lineTo(editor.width * z, g.pos * z + 0.5); }
      ctx.stroke();
    });
    ctx.restore();
  });
}
