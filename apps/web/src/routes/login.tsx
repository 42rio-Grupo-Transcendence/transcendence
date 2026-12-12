import { useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { BrandLogo } from '@/components/ui/brand-logo';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ApiError, authApi } from '@/lib/api';
import { isValidEmail } from '@/lib/login-attempts';
import { safeRedirect, setSession } from '@/lib/session';

export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } =>
    typeof search['redirect'] === 'string'
      ? { redirect: search['redirect'] }
      : {},
  head: () => ({
    meta: [
      { title: 'Entrar · CommonRoom' },
      {
        name: 'description',
        content: 'Bem-vindo de volta ao seu clube de histórias.',
      },
      { property: 'og:title', content: 'Entrar · CommonRoom' },
      {
        property: 'og:description',
        content: 'Bem-vindo de volta ao seu clube de histórias.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { redirect: redirectTo } = Route.useSearch();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string>();
  const [passwordError, setPasswordError] = useState<string>();
  const [authError, setAuthError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const eErr = !email.trim()
      ? 'Informe seu e-mail.'
      : !isValidEmail(email)
        ? 'Digite um e-mail válido, como voce@exemplo.com.'
        : undefined;
    const pErr = password ? undefined : 'Informe sua senha.';
    setEmailError(eErr);
    setPasswordError(pErr);
    if (eErr || pErr) return;
    setLoading(true);
    setAuthError(undefined);
    try {
      const { user } = await authApi.login({ email: email.trim(), password });
      setSession(queryClient, user);
      setPassword('');
      await navigate({ to: safeRedirect(redirectTo) });
    } catch (error) {
      setAuthError(
        error instanceof ApiError && error.status === 401
          ? 'E-mail ou senha incorretos.'
          : error instanceof Error
            ? error.message
            : 'Não foi possível entrar.',
      );
    } finally {
      setLoading(false);
    }
  };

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
          <h1 className="font-serif text-4xl font-semibold">Entrar</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Bem-vindo de volta ao seu clube de histórias.
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-6 flex gap-3 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm"
            >
              <AlertCircle
                className="mt-0.5 size-4 shrink-0 text-destructive"
                aria-hidden
              />
              <p className="font-medium text-destructive">{authError}</p>
            </div>
          )}

          <form
            noValidate
            onSubmit={(e) => void onSubmit(e)}
            className="mt-6 space-y-5"
          >
            <Input
              label="E-mail"
              type="email"
              autoComplete="email"
              placeholder="voce@exemplo.com"
              maxLength={255}
              value={email}
              error={emailError}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div className="space-y-2">
              <div className="relative">
                <Input
                  label="Senha"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  maxLength={128}
                  value={password}
                  error={passwordError}
                  className="pr-10"
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  aria-pressed={showPassword}
                  className="absolute right-1 top-[26px] flex size-9 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <div className="flex items-center justify-end gap-3">
                <Link
                  to="/forgot-password"
                  className="text-xs text-accent underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring dark:text-primary"
                >
                  Esqueci minha senha
                </Link>
              </div>
            </div>
            <Button
              type="submit"
              className="w-full"
              size="lg"
              loading={loading}
            >
              Entrar
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Não tem conta?{' '}
            <Link
              to="/register"
              className="font-medium text-foreground underline underline-offset-4 hover:text-accent"
            >
              Criar conta
            </Link>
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
