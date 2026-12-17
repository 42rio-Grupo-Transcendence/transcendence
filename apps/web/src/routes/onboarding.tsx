import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { Check } from 'lucide-react';
import { BrandLogo } from '@/components/ui/brand-logo';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import {
  GENRES,
  MEDIA_TYPES,
  PREFS_KEY,
  selectionLabel,
} from '@/lib/onboarding';

export const Route = createFileRoute('/onboarding')({
  head: () => ({
    meta: [
      { title: 'Seus interesses · CommonRoom' },
      {
        name: 'description',
        content: 'Conte o que você gosta de ler e assistir.',
      },
      { property: 'og:title', content: 'Seus interesses · CommonRoom' },
      {
        property: 'og:description',
        content: 'Conte o que você gosta de ler e assistir.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: OnboardingPage,
});

function Chip({
  label,
  selected,
  onToggle,
}: {
  label: string;
  selected: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm transition-all active:scale-95 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
        selected
          ? 'border-foreground bg-foreground font-medium text-background dark:border-primary dark:bg-primary dark:text-primary-foreground'
          : 'border-border bg-card text-foreground hover:border-primary'
      }`}
    >
      {selected && <Check size={14} aria-hidden />}
      {label}
    </button>
  );
}

function OnboardingPage() {
  const [selected, setSelected] = useState<string[]>([]);
  const navigate = useNavigate();

  const toggleItem = (v: string) =>
    setSelected((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]));

  const onContinue = () => {
    if (!selected.length) return;
    // Demonstração: as preferências ficam só nesta aba até existirem contas.
    sessionStorage.setItem(PREFS_KEY, JSON.stringify(selected));
    void navigate({
      to: '/home',
      search: { modo: 'personalizado', visao: 'primeiro' },
    });
  };

  const onSkip = () => {
    sessionStorage.removeItem(PREFS_KEY);
    void navigate({
      to: '/home',
      search: { modo: 'popular', visao: 'primeiro' },
    });
  };

  const group = (title: string, items: readonly string[]) => (
    <fieldset className="mt-8">
      <legend className="text-sm font-semibold">{title}</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {items.map((i) => (
          <Chip
            key={i}
            label={i}
            selected={selected.includes(i)}
            onToggle={() => toggleItem(i)}
          />
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto grid h-16 max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5">
          <span className="truncate text-sm font-medium">Seus interesses</span>
          <div className="flex shrink-0 items-center gap-4">
            <BrandLogo
              variant="compact"
              className="hidden text-[11px] sm:inline-flex"
            />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex flex-1 justify-center px-5 py-8 sm:items-center sm:py-12">
        <div className="flex w-full max-w-xl flex-col sm:rounded-2xl sm:border sm:border-border sm:bg-card sm:p-10 sm:shadow-sm">
          <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
            O que você gosta de ler e assistir?
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Usamos isso para sugerir obras e clubes. Você pode mudar depois no
            perfil.
          </p>
          {group('Tipos de mídia', MEDIA_TYPES)}
          {group('Gêneros', GENRES)}
          <div className="mt-auto pt-10 sm:mt-10 sm:pt-0">
            <p aria-live="polite" className="text-xs text-muted-foreground">
              {selectionLabel(selected.length)}
            </p>
            <Button
              className="mt-3 w-full"
              size="lg"
              disabled={!selected.length}
              onClick={onContinue}
            >
              Continuar
            </Button>
            <button
              type="button"
              onClick={onSkip}
              className="mx-auto mt-4 block rounded-sm text-sm font-medium underline underline-offset-4 hover:text-accent focus-visible:ring-2 focus-visible:ring-ring dark:hover:text-primary"
            >
              Pular por agora
            </button>
          </div>
        </div>
      </main>

      <footer className="border-t border-border py-5">
        <nav
          aria-label="Links legais"
          className="flex justify-center gap-6 text-xs text-muted-foreground"
        >
          <Link
            to="/privacy"
            className="underline-offset-4 hover:text-foreground hover:underline"
          >
            Política de Privacidade
          </Link>
          <Link
            to="/terms"
            className="underline-offset-4 hover:text-foreground hover:underline"
          >
            Termos de Uso
          </Link>
        </nav>
      </footer>
    </div>
  );
}
