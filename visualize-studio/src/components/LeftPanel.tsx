import { FolderOpen, Layers, LayoutTemplate, Palette, Shapes, Sparkles, Type, Image as ImageIcon, X } from 'lucide-react';
import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cx } from './ui';
import { TextPanel } from './panels/TextPanel';
import { ImagesPanel } from './panels/ImagesPanel';
import { ElementsPanel } from './panels/ElementsPanel';
import { AiPanel } from './panels/AiPanel';
import { TemplatesPanel } from './panels/TemplatesPanel';
import { ColorsPanel } from './panels/ColorsPanel';
import { LayersPanel } from './panels/LayersPanel';
import { ProjectsPanel } from './panels/ProjectsPanel';

export type PanelId = 'text' | 'images' | 'elements' | 'ai' | 'templates' | 'colors' | 'layers' | 'projects';

const ITEMS: { id: PanelId; label: string; icon: LucideIcon; panel: ComponentType }[] = [
  { id: 'templates', label: 'Vorlagen', icon: LayoutTemplate, panel: TemplatesPanel },
  { id: 'text', label: 'Text', icon: Type, panel: TextPanel },
  { id: 'images', label: 'Bilder', icon: ImageIcon, panel: ImagesPanel },
  { id: 'elements', label: 'Formen', icon: Shapes, panel: ElementsPanel },
  { id: 'ai', label: 'KI', icon: Sparkles, panel: AiPanel },
  { id: 'colors', label: 'Farben', icon: Palette, panel: ColorsPanel },
  { id: 'layers', label: 'Ebenen', icon: Layers, panel: LayersPanel },
  { id: 'projects', label: 'Projekte', icon: FolderOpen, panel: ProjectsPanel },
];

export function LeftPanel({ open, onOpen }: { open: PanelId | null; onOpen: (p: PanelId | null) => void }) {
  const current = ITEMS.find((i) => i.id === open);
  const Panel = current?.panel;
  return (
    <div className="relative z-10 flex h-full shrink-0">
      <nav className="flex w-[68px] flex-col items-center gap-1 border-r border-zinc-200/80 bg-white py-3 dark:border-zinc-800 dark:bg-zinc-950">
        {ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onOpen(open === id ? null : id)}
            className={cx(
              'group flex w-14 flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-medium transition-colors',
              open === id ? 'bg-accent-50 text-accent-600 dark:bg-accent-500/15 dark:text-accent-400' : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100',
            )}
          >
            <Icon size={20} strokeWidth={1.75} />
            {label}
          </button>
        ))}
      </nav>
      {Panel && (
        <aside key={open} className="animate-in scroll-thin relative w-[300px] overflow-x-hidden overflow-y-auto max-xl:absolute max-xl:inset-y-0 max-xl:left-[68px] max-xl:shadow-2xl border-r border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-950">
          <button onClick={() => onOpen(null)} title="Schließen" className="absolute top-3.5 right-3 z-10 rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200">
            <X size={15} />
          </button>
          <Panel />
        </aside>
      )}
    </div>
  );
}
