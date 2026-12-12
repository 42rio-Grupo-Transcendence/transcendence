import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Hover/active feedback that stays visible on every surface: `--muted` is the same
 * color as `--background`, so a `bg-muted` hover is invisible on the page and on the
 * header. The gold tint reads on both paper and midnight.
 */
const FEEDBACK =
  'transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring';

export interface ThemeToggleProps {
  /** `pill` = the two-option segmented control, `icon` = the single header button. */
  variant?: 'pill' | 'icon';
  className?: string;
}

/** Light/dark switch. The choice is local to the page until real accounts exist. */
export function ThemeToggle({ variant = 'pill', className }: ThemeToggleProps) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    return () => document.documentElement.classList.remove('dark');
  }, [dark]);

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={() => setDark((d) => !d)}
        aria-label={dark ? 'Ativar modo claro' : 'Ativar modo escuro'}
        className={cn(
          'relative flex size-10 shrink-0 items-center justify-center rounded-full text-foreground',
          FEEDBACK,
          className,
        )}
      >
        {dark ? <Sun className="size-5" /> : <Moon className="size-5" />}
      </button>
    );
  }

  const chip = (on: boolean) =>
    cn(
      'flex size-8 items-center justify-center rounded-full',
      FEEDBACK,
      on
        ? dark
          ? 'bg-primary/20 text-primary'
          : 'bg-primary/20 text-accent'
        : 'text-muted-foreground',
    );

  return (
    <div
      className={cn(
        'flex rounded-full border border-border bg-card p-1',
        className,
      )}
    >
      <button
        type="button"
        aria-label="Ativar modo claro"
        aria-pressed={!dark}
        onClick={() => setDark(false)}
        className={chip(!dark)}
      >
        <Sun size={16} />
      </button>
      <button
        type="button"
        aria-label="Ativar modo escuro"
        aria-pressed={dark}
        onClick={() => setDark(true)}
        className={chip(dark)}
      >
        <Moon size={15} />
      </button>
    </div>
  );
}
