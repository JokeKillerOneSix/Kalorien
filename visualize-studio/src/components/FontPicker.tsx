import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { CURATED_FONTS, getFontList, loadFont, loadFontPreview, type FontInfo } from '../editor/fonts';
import { cx } from './ui';

const CATEGORIES = ['Alle', 'Serifenlos', 'Serif', 'Display', 'Handschrift', 'Monospace'] as const;

export function FontPicker({ value, onChange }: { value: string; onChange: (family: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>('Alle');
  const [fonts, setFonts] = useState<FontInfo[]>(CURATED_FONTS);
  const [hover, setHover] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (open) { getFontList().then(setFonts); setTimeout(() => searchRef.current?.focus(), 30); } }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return fonts.filter((f) => (cat === 'Alle' || f.category === cat) && (!q || f.family.toLowerCase().includes(q))).slice(0, 150);
  }, [fonts, query, cat]);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex h-9 w-full items-center justify-between rounded-lg border border-zinc-200 bg-white px-3 text-sm hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-zinc-600"
        style={{ fontFamily: `"${value}"` }}
      >
        <span className="truncate">{value}</span>
        <ChevronDown size={14} className="shrink-0 text-zinc-400" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="animate-pop absolute top-11 right-0 z-40 w-[268px] overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-900">
            <div className="border-b border-zinc-100 p-2 dark:border-zinc-800">
              <div className="flex items-center gap-2 rounded-lg bg-zinc-100 px-2 dark:bg-zinc-800">
                <Search size={14} className="text-zinc-400" />
                <input ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Schrift suchen …" className="h-8 flex-1 bg-transparent text-sm outline-none" />
              </div>
              <div className="scroll-thin mt-2 flex gap-1 overflow-x-auto pb-1">
                {CATEGORIES.map((c) => (
                  <button key={c} onClick={() => setCat(c)} className={cx('shrink-0 rounded-full px-2 py-0.5 text-[11px]', cat === c ? 'bg-accent-500 text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300')}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
            <div className="scroll-thin max-h-80 overflow-y-auto p-1">
              {filtered.map((f) => <FontRow key={f.family} font={f} active={f.family === value} hovered={hover === f.family} onHover={setHover} onPick={async () => { await loadFont(f.family); onChange(f.family); setOpen(false); }} />)}
              {!filtered.length && <div className="p-4 text-center text-xs text-zinc-500">Keine Schrift gefunden.</div>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function FontRow({ font, active, onPick, onHover }: { font: FontInfo; active: boolean; hovered: boolean; onPick: () => void; onHover: (f: string | null) => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { loadFontPreview(font.family); io.disconnect(); } });
    io.observe(el);
    return () => io.disconnect();
  }, [font.family]);
  return (
    <button
      ref={ref}
      onClick={onPick}
      onMouseEnter={() => onHover(font.family)}
      className={cx('flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800', active && 'bg-accent-50 text-accent-700 dark:bg-accent-500/15 dark:text-accent-300')}
    >
      <span className="truncate text-[17px]" style={{ fontFamily: `"${font.family}", system-ui` }}>{font.family}</span>
      <span className="ml-2 shrink-0 text-[10px] text-zinc-400">{font.category}</span>
    </button>
  );
}
