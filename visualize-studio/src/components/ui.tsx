import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

export function Section({ title, children, defaultOpen = true, action }: { title: string; children: ReactNode; defaultOpen?: boolean; action?: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-zinc-100 px-4 py-3 last:border-0 dark:border-zinc-800/80">
      <div className="flex items-center justify-between">
        <button onClick={() => setOpen(!open)} className="flex flex-1 items-center gap-1.5 text-left text-[11px] font-semibold uppercase tracking-wider text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200">
          <ChevronDown size={13} className={cx('transition-transform', !open && '-rotate-90')} />
          {title}
        </button>
        {action}
      </div>
      {open && <div className="animate-in mt-3 space-y-3">{children}</div>}
    </div>
  );
}

export function Slider({ label, value, min, max, step = 1, onChange, unit = '', format }: {
  label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; unit?: string; format?: (v: number) => string;
}) {
  return (
    <label className="block">
      <div className="mb-0.5 flex items-center justify-between text-xs">
        <span className="text-zinc-600 dark:text-zinc-400">{label}</span>
        <NumberInput value={value} onChange={(v) => onChange(Math.max(min, Math.min(max, v)))} display={format ? format(value) : undefined} unit={unit} step={step} />
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} />
    </label>
  );
}

function NumberInput({ value, onChange, display, unit, step }: { value: number; onChange: (v: number) => void; display?: string; unit: string; step: number }) {
  const [text, setText] = useState<string | null>(null);
  const shown = display ?? `${Number.isInteger(step) ? Math.round(value) : value.toFixed(step < 0.1 ? 2 : 1)}${unit}`;
  return (
    <input
      className="w-14 rounded bg-transparent text-right text-xs tabular-nums text-zinc-800 outline-none focus:bg-zinc-100 dark:text-zinc-200 dark:focus:bg-zinc-800"
      value={text ?? shown}
      onFocus={() => setText(String(Number.isInteger(step) ? Math.round(value) : value))}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => { if (text !== null) { const v = parseFloat(text.replace(',', '.')); if (!Number.isNaN(v)) onChange(v); } setText(null); }}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
    />
  );
}

export function ColorField({ label, value, onChange, allowNone }: { label?: string; value: string; onChange: (v: string) => void; allowNone?: boolean }) {
  const [hex, setHex] = useState(value);
  useEffect(() => setHex(value), [value]);
  const none = !value;
  return (
    <div className="flex items-center gap-2">
      {label && <span className="w-24 shrink-0 text-xs text-zinc-600 dark:text-zinc-400">{label}</span>}
      <div className={cx('relative h-7 w-7 shrink-0 overflow-hidden rounded-md ring-1 ring-zinc-200 dark:ring-zinc-700', none && 'checker')}>
        <input type="color" className="absolute inset-0 h-full w-full" value={value || '#ffffff'} onChange={(e) => onChange(e.target.value)} style={{ opacity: none ? 0 : 1 }} />
      </div>
      <input
        className="h-7 min-w-0 flex-1 rounded-md border border-zinc-200 bg-white px-2 text-xs uppercase tabular-nums outline-none focus:border-accent-400 dark:border-zinc-700 dark:bg-zinc-900"
        value={none ? '' : hex}
        placeholder={allowNone ? 'Keine' : ''}
        onChange={(e) => setHex(e.target.value)}
        onBlur={() => { if (/^#?[0-9a-f]{6}$/i.test(hex)) onChange(hex.startsWith('#') ? hex : '#' + hex); else setHex(value); }}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
      />
      {allowNone && !none && (
        <button onClick={() => onChange('')} className="text-[11px] text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200">Entf.</button>
      )}
    </div>
  );
}

export function Button({ variant = 'secondary', size = 'md', className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; size?: 'sm' | 'md' }) {
  return (
    <button
      {...props}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-all active:scale-[.98] disabled:pointer-events-none disabled:opacity-40',
        size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-9 px-3.5 text-sm',
        variant === 'primary' && 'bg-accent-500 text-white shadow-sm shadow-accent-500/20 hover:bg-accent-600',
        variant === 'secondary' && 'bg-zinc-100 text-zinc-800 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700',
        variant === 'ghost' && 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100',
        variant === 'danger' && 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40',
        className,
      )}
    />
  );
}

export function IconButton({ active, className, title, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      {...props}
      title={title}
      aria-label={title}
      className={cx(
        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors disabled:pointer-events-none disabled:opacity-30',
        active ? 'bg-accent-50 text-accent-600 dark:bg-accent-500/15 dark:text-accent-400' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100',
        className,
      )}
    />
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: ReactNode; title?: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800">
      {options.map((o) => (
        <button
          key={o.value}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cx(
            'flex h-7 flex-1 items-center justify-center rounded-md text-xs font-medium transition-all',
            value === o.value ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-600 dark:text-white' : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
      {label}
      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx('relative h-5 w-9 rounded-full transition-colors', checked ? 'bg-accent-500' : 'bg-zinc-200 dark:bg-zinc-700')}
      >
        <span className={cx('absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform', checked && 'translate-x-4')} />
      </button>
    </label>
  );
}

export function Select({ value, onChange, options, className }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className?: string }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cx('h-8 w-full rounded-lg border border-zinc-200 bg-white px-2 text-xs outline-none focus:border-accent-400 dark:border-zinc-700 dark:bg-zinc-900', className)}
    >
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cx('h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm outline-none transition-colors placeholder:text-zinc-400 focus:border-accent-400 focus:ring-2 focus:ring-accent-500/15 dark:border-zinc-700 dark:bg-zinc-900', props.className)}
    />
  );
}

export function PanelTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="px-4 pt-4 pb-2">
      <h2 className="text-sm font-semibold">{children}</h2>
      {sub && <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{sub}</p>}
    </div>
  );
}

export function Spinner({ size = 16 }: { size?: number }) {
  return <span style={{ width: size, height: size }} className="inline-block animate-spin rounded-full border-2 border-current border-r-transparent" />;
}
