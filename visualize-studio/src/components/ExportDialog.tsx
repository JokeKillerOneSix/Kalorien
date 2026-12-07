import { useState } from 'react';
import { Download, FileImage, FileText, FileType2, X } from 'lucide-react';
import { useEditor } from '../editor/context';
import { exportDesign, type ExportFormat } from '../editor/export';
import { Button, Segmented, Slider, Toggle, cx } from './ui';

const FORMATS: { id: ExportFormat; label: string; desc: string; icon: typeof FileImage }[] = [
  { id: 'png', label: 'PNG', desc: 'Beste Qualität, Transparenz möglich', icon: FileImage },
  { id: 'jpg', label: 'JPG', desc: 'Kleine Datei, ideal für Social Media', icon: FileImage },
  { id: 'pdf', label: 'PDF', desc: 'Zum Drucken und Teilen', icon: FileText },
  { id: 'svg', label: 'SVG', desc: 'Vektor, frei skalierbar', icon: FileType2 },
];

export function ExportDialog({ onClose }: { onClose: () => void }) {
  const editor = useEditor();
  const [format, setFormat] = useState<ExportFormat>('png');
  const [scale, setScale] = useState('1');
  const [transparent, setTransparent] = useState(false);
  const [quality, setQuality] = useState(92);
  const canTransparent = format === 'png' || format === 'svg';
  const s = Number(scale);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-[2px]" onMouseDown={onClose}>
      <div className="animate-pop w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-zinc-900" onMouseDown={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">Exportieren</h2>
          <button onClick={onClose} className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"><X size={17} /></button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {FORMATS.map((f) => (
            <button key={f.id} onClick={() => setFormat(f.id)} className={cx('flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all', format === f.id ? 'border-accent-400 bg-accent-50/60 ring-2 ring-accent-500/15 dark:bg-accent-500/10' : 'border-zinc-200 hover:border-zinc-300 dark:border-zinc-700 dark:hover:border-zinc-600')}>
              <f.icon size={18} className={format === f.id ? 'text-accent-600 dark:text-accent-400' : 'text-zinc-400'} />
              <div>
                <div className="text-sm font-semibold">{f.label}</div>
                <div className="text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">{f.desc}</div>
              </div>
            </button>
          ))}
        </div>

        <div className="mt-5 space-y-4">
          {format !== 'svg' && (
            <div>
              <div className="mb-1.5 flex justify-between text-xs"><span className="text-zinc-600 dark:text-zinc-400">Größe</span><span className="tabular-nums text-zinc-500">{Math.round(editor.width * s)} × {Math.round(editor.height * s)} px</span></div>
              <Segmented value={scale} onChange={setScale} options={[{ value: '0.5', label: '0,5×' }, { value: '1', label: '1×' }, { value: '2', label: '2×' }, { value: '3', label: '3×' }]} />
            </div>
          )}
          {format === 'jpg' && <Slider label="Qualität" value={quality} min={40} max={100} unit="%" onChange={setQuality} />}
          <div className={cx(!canTransparent && 'pointer-events-none opacity-40')}>
            <Toggle label="Transparenter Hintergrund" checked={transparent && canTransparent} onChange={setTransparent} />
          </div>
        </div>

        <Button variant="primary" className="mt-6 h-10 w-full" onClick={() => { exportDesign(editor, { format, scale: s, transparent, quality: quality / 100 }); onClose(); }}>
          <Download size={16} /> {FORMATS.find((f) => f.id === format)!.label} herunterladen
        </Button>
      </div>
    </div>
  );
}
