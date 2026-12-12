import {
  Link,
  useCanGoBack,
  useNavigate,
  useRouter,
} from '@tanstack/react-router';
import { type ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { BrandLogo } from './brand-logo';
import { ThemeToggle } from './theme-toggle';

export interface LegalSection {
  title: string;
  body: ReactNode;
}

export function LegalPage({
  title,
  updated,
  sections,
  seeAlso,
}: {
  title: string;
  updated: string;
  sections: LegalSection[];
  seeAlso: { to: '/privacy' | '/terms'; label: string };
}) {
  const navigate = useNavigate();
  const router = useRouter();
  // False when this page was opened directly (new tab, pasted link): then "Voltar" goes home
  // instead of leaving the site.
  const canGoBack = useCanGoBack();

  const goBack = () => {
    if (canGoBack) router.history.back();
    else void navigate({ to: '/' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto grid h-16 max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={goBack}
              className="flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronLeft size={16} aria-hidden /> Voltar
            </button>
            <span className="truncate text-sm font-medium">{title}</span>
          </div>
          <div className="flex shrink-0 items-center gap-4">
            <BrandLogo
              variant="compact"
              className="hidden text-[11px] sm:inline-flex"
            />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10 sm:py-14">
        <h1 className="font-serif text-4xl font-semibold sm:text-5xl">
          {title}
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">{updated}</p>

        <nav
          aria-label="Nesta página"
          className="mt-8 rounded-xl border border-border bg-card p-5"
        >
          <p className="section-kicker">Nesta página</p>
          <ol className="mt-3 space-y-2 text-sm">
            {sections.map((s, i) => (
              <li key={s.title}>
                {/* replace: jumping between sections must not add history entries,
                    or "Voltar" would walk back through them before leaving the page. */}
                <Link
                  to="."
                  hash={`secao-${i + 1}`}
                  replace
                  className="underline-offset-4 hover:text-accent hover:underline dark:hover:text-primary"
                >
                  {i + 1}. {s.title}
                </Link>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-10 space-y-10">
          {sections.map((s, i) => (
            <section
              key={s.title}
              id={`secao-${i + 1}`}
              className="scroll-mt-24"
              aria-labelledby={`secao-${i + 1}-titulo`}
            >
              <h2
                id={`secao-${i + 1}-titulo`}
                className="font-serif text-2xl font-semibold"
              >
                {i + 1}. {s.title}
              </h2>
              <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-foreground/85">
                {s.body}
              </div>
            </section>
          ))}
        </div>

        <p className="mt-12 border-t border-border pt-6 text-sm text-muted-foreground">
          Veja também:{' '}
          <Link
            to={seeAlso.to}
            className="font-medium text-foreground underline underline-offset-4 hover:text-accent"
          >
            {seeAlso.label}
          </Link>
        </p>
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
