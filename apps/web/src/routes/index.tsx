import { createFileRoute, Link } from '@tanstack/react-router';
import { BookOpen, Film, LockKeyhole } from 'lucide-react';
import { BrandLogo } from '@/components/ui/brand-logo';
import { buttonVariants } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { cn } from '@/lib/utils';

const DESCRIPTION =
  'Clubes de livros, filmes e séries com ciclos, checkpoints e conversas que só abrem quando você chega lá.';

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: 'CommonRoom · Leia e assista junto, sem spoilers' },
      { name: 'description', content: DESCRIPTION },
      {
        property: 'og:title',
        content: 'CommonRoom · Toda história fica melhor em companhia',
      },
      { property: 'og:description', content: DESCRIPTION },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: PublicLandingPage,
});

const STEPS = [
  {
    title: 'Encontre um clube',
    description: 'Busque por obra, gênero ou idioma.',
  },
  {
    title: 'Entre em um ciclo',
    description: 'Cada ciclo tem uma obra, datas e checkpoints.',
  },
  {
    title: 'Converse sem spoiler',
    description: 'Discussões e chats abrem conforme o seu progresso.',
  },
];

function SignupLink() {
  return (
    <Link
      to="/register"
      className={cn(
        buttonVariants({ variant: 'primary', size: 'lg' }),
        'h-12 w-full',
      )}
    >
      Criar conta grátis
    </Link>
  );
}

function PublicLandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-20 max-w-3xl items-center justify-between gap-3 px-5 sm:px-8">
          <BrandLogo variant="compact" className="text-xs sm:text-sm" />
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <ThemeToggle variant="icon" />
            <Link
              to="/login"
              className="rounded-lg px-3 py-2 text-sm font-medium underline-offset-4 transition-colors hover:bg-primary/15 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              Entrar
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-10 px-5 pb-12 pt-6 sm:space-y-12 sm:px-8 sm:pb-16 sm:pt-8">
        <section aria-labelledby="landing-title">
          <img
            src="/images/common-room.jpg"
            alt="Sala acolhedora com arco arquitetônico, livros abertos, luz dourada e um céu estrelado"
            width={1536}
            height={864}
            fetchPriority="high"
            className="aspect-video w-full rounded-xl border border-border object-cover shadow-sm"
          />
          <h1
            id="landing-title"
            className="mt-6 max-w-2xl font-serif text-3xl font-semibold leading-[1.2] tracking-tight sm:mt-8 sm:text-[44px]"
          >
            Leia e assista junto, no seu ritmo, sem spoilers.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
            {DESCRIPTION}
          </p>
          <div className="mt-6 space-y-3">
            <SignupLink />
            <Link
              to="/login"
              className={cn(
                buttonVariants({ variant: 'outline', size: 'lg' }),
                'h-12 w-full',
              )}
            >
              Já tenho conta
            </Link>
          </div>
        </section>

        <section aria-labelledby="how-title">
          <h2 id="how-title" className="font-serif text-2xl font-semibold">
            Como funciona
          </h2>
          <ol className="mt-5 space-y-5">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex items-start gap-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold sm:text-base">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <aside
          aria-labelledby="spoiler-title"
          className="rounded-xl border border-primary/30 bg-primary/10 p-5 sm:p-6"
        >
          <div className="flex items-center gap-3">
            <LockKeyhole
              className="size-5 shrink-0 text-accent dark:text-primary"
              aria-hidden="true"
            />
            <h2
              id="spoiler-title"
              className="text-sm font-semibold sm:text-base"
            >
              Spoiler só depois do checkpoint
            </h2>
          </div>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Você vê apenas o marcador da conversa, mas o título e o conteúdo
            ficam bloqueados até você declarar que chegou naquele ponto.
          </p>
        </aside>

        <section aria-labelledby="clubs-title">
          <h2 id="clubs-title" className="font-serif text-2xl font-semibold">
            Clubes ativos agora
          </h2>
          <ul className="mt-5 space-y-3">
            <li className="flex items-center gap-4 rounded-xl border border-border bg-card p-4">
              <img
                src="/images/club-sci-fi.jpg"
                alt=""
                width={56}
                height={56}
                loading="lazy"
                className="size-14 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0">
                <h3 className="font-semibold">Sci-Fi After Dark</h3>
                <p className="mt-1 flex items-center gap-1.5 text-xs leading-5 text-muted-foreground sm:text-sm">
                  <BookOpen className="size-3.5 shrink-0" aria-hidden="true" />
                  Lendo Duna · 18 membros
                </p>
              </div>
            </li>
            <li className="flex items-center gap-4 rounded-xl border border-border bg-card p-4">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/15 text-accent dark:text-primary">
                <Film className="size-7" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="font-semibold">Studio Ghibli Club</h3>
                <p className="mt-1 text-xs leading-5 text-muted-foreground sm:text-sm">
                  Assistindo A Viagem de Chihiro · 24 membros
                </p>
              </div>
            </li>
          </ul>
          <p className="mb-5 mt-5 text-sm leading-6 text-muted-foreground">
            Para ver e participar dos clubes, crie uma conta.
          </p>
          <SignupLink />
        </section>
      </main>

      <footer className="border-t border-border px-5 py-7">
        <nav
          aria-label="Links legais"
          className="flex flex-wrap justify-center gap-x-6 gap-y-3 text-xs text-muted-foreground"
        >
          <Link
            to="/privacy"
            className="rounded underline underline-offset-4 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            Política de Privacidade
          </Link>
          <Link
            to="/terms"
            className="rounded underline underline-offset-4 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            Termos de Uso
          </Link>
        </nav>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          © CommonRoom · 42
        </p>
      </footer>
    </div>
  );
}
