import type { Editor } from './Editor';

export type ExportFormat = 'png' | 'jpg' | 'pdf' | 'svg';

export interface ExportOptions {
  format: ExportFormat;
  scale: number;
  transparent: boolean;
  quality: number;
}

function download(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function safeName(name: string) {
  return (name || 'design').replace(/[^\p{L}\p{N}\-_ ]/gu, '').trim().replace(/\s+/g, '-') || 'design';
}

export async function exportDesign(editor: Editor, opts: ExportOptions) {
  // PDF-Bibliothek erst bei Bedarf laden (hält den Start schnell)
  const jsPDF = opts.format === 'pdf' ? (await import('jspdf')).jsPDF : null;
  const c = editor.canvas;
  const name = safeName(editor.name);
  const transparent = opts.transparent && (opts.format === 'png' || opts.format === 'svg');
  const bg = c.backgroundColor;

  editor.withNaturalSize(() => {
    if (transparent) c.backgroundColor = '';
    if (opts.format === 'jpg' && !bg) c.backgroundColor = '#ffffff';
    try {
      if (opts.format === 'png' || opts.format === 'jpg') {
        const url = c.toDataURL({ format: opts.format === 'jpg' ? 'jpeg' : 'png', quality: opts.quality, multiplier: opts.scale });
        download(url, `${name}.${opts.format}`);
      } else if (opts.format === 'svg') {
        const svg = c.toSVG({ width: `${editor.width}`, height: `${editor.height}`, viewBox: { x: 0, y: 0, width: editor.width, height: editor.height } });
        const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
        download(url, `${name}.svg`);
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      } else {
        const url = c.toDataURL({ format: 'jpeg', quality: 0.95, multiplier: opts.scale });
        const pdf = new jsPDF!({ orientation: editor.width >= editor.height ? 'landscape' : 'portrait', unit: 'px', format: [editor.width, editor.height], hotfixes: ['px_scaling'] });
        pdf.addImage(url, 'JPEG', 0, 0, editor.width, editor.height);
        pdf.save(`${name}.pdf`);
      }
    } finally {
      c.backgroundColor = bg;
    }
  });
}
