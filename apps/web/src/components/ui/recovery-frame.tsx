import { Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { BrandLogo } from './brand-logo';
import { ThemeToggle } from './theme-toggle';

export function RecoveryFrame({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
          <BrandLogo variant="compact" className="text-[12px]" />
          <ThemeToggle />
        </div>
      </header>
      <main className="flex flex-1 items-start justify-center px-5 py-8 sm:items-center sm:py-12">
        <div className="w-full max-w-md sm:rounded-2xl sm:border sm:border-border sm:bg-card sm:p-10 sm:shadow-sm">
          <Link
            to="/login"
            className="-ml-2 mb-6 inline-flex items-center gap-2 rounded-md px-2 py-2 text-xs text-muted-foreground transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft size={14} aria-hidden /> Voltar para entrar
          </Link>
          <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
          {children}
          <p className="mt-6 text-xs text-muted-foreground">
            Demonstração: nenhum e-mail é enviado e nenhuma senha é alterada.
          </p>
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
