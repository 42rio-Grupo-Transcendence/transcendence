import { useQueryClient } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { BrandLogo } from '@/components/ui/brand-logo';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { ApiError, authApi } from '@/lib/api';
import { setSession } from '@/lib/session';
import {
  PASSWORD_HINT,
  validateEmailFormat,
  validatePassword,
  validateUsername,
} from '@/lib/register-rules';

export const Route = createFileRoute('/register')({
  head: () => ({
    meta: [
      { title: 'Criar conta · CommonRoom' },
      {
        name: 'description',
        content: 'Descubra histórias e viva cada uma com seu clube.',
      },
      { property: 'og:title', content: 'Criar conta · CommonRoom' },
      {
        property: 'og:description',
        content: 'Descubra histórias e viva cada uma com seu clube.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: RegisterPage,
});

type FieldErrors = {
  username?: string;
  email?: React.ReactNode;
  password?: string;
  form?: string;
};

function RegisterPage() {
  const queryClient = useQueryClient();
  const [dark, setDark] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    return () => document.documentElement.classList.remove('dark');
  }, [dark]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading || !accepted) return;
    const next: FieldErrors = {};
    const u = validateUsername(username);
    const m = validateEmailFormat(email);
    const p = validatePassword(password);
    if (u) next.username = u;
    if (m) next.email = m;
    if (p) next.password = p;
    setErrors(next);
    if (u || m || p) return;
    setLoading(true);
    try {
      const credentials = { email: email.trim(), password };
      await authApi.register({ username: username.trim(), ...credentials });
      // The API does not open a session on sign-up, so sign in right away.
      const { user } = await authApi.login(credentials);
      setSession(queryClient, user);
      setPassword('');
      setDone(true);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrors({
          email: (
            <>
              Este e-mail ou nome de usuário já está cadastrado.{' '}
              <Link
                to="/login"
                className="font-medium underline underline-offset-2"
              >
                Entrar?
              </Link>
            </>
          ),
        });
      } else {
        setErrors({
          form:
            error instanceof Error
              ? error.message
              : 'Não foi possível criar a conta.',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const legalLink =
    'underline underline-offset-2 hover:text-accent dark:hover:text-primary';

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
          <BrandLogo variant="compact" className="text-[12px]" />
          <div className="flex rounded-full border border-border bg-card p-1">
            <button
              aria-label="Ativar modo claro"
              aria-pressed={!dark}
              onClick={() => setDark(false)}
              className={`flex size-8 items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring ${!dark ? 'bg-primary/20 text-accent' : 'text-muted-foreground'}`}
            >
              <Sun size={16} />
            </button>
            <button
              aria-label="Ativar modo escuro"
              aria-pressed={dark}
              onClick={() => setDark(true)}
              className={`flex size-8 items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring ${dark ? 'bg-primary/20 text-primary' : 'text-muted-foreground'}`}
            >
              <Moon size={15} />
            </button>
          </div>
        </div>
      </header>

      <main className="flex flex-1 items-start justify-center px-5 py-8 sm:items-center sm:py-12">
        <div className="w-full max-w-md sm:rounded-2xl sm:border sm:border-border sm:bg-card sm:p-10 sm:shadow-sm">
          {done ? (
            <div role="status" className="text-center">
              <CheckCircle2
                className="mx-auto size-10 text-success"
                aria-hidden
              />
              <h1 className="mt-4 font-serif text-3xl font-semibold">
                Tudo certo!
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Sua conta foi criada e você já está conectado.
              </p>
              <Link
                to="/onboarding"
                className={`${buttonVariants({ size: 'lg' })} mt-6 w-full`}
              >
                Continuar para seus interesses
              </Link>
              <Link
                to="/home"
                search={{ visao: 'primeiro', modo: 'popular' }}
                className={`${buttonVariants({ variant: 'outline', size: 'lg' })} mt-3 w-full`}
              >
                Explorar agora
              </Link>
              <Link
                to="/login"
                className="mt-4 block text-sm underline underline-offset-4 hover:text-accent"
              >
                Ir para o login
              </Link>
            </div>
          ) : (
            <>
              <h1 className="font-serif text-4xl font-semibold">
                Crie sua conta
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Descubra histórias e viva cada uma com seu clube.
              </p>
              <form
                noValidate
                onSubmit={(e) => void onSubmit(e)}
                className="mt-6 space-y-5"
              >
                {errors.form && (
                  <p
                    role="alert"
                    className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive"
                  >
                    {errors.form}
                  </p>
                )}
                <Input
                  label="Nome de usuário"
                  placeholder="Como você quer ser chamado"
                  autoComplete="username"
                  maxLength={30}
                  value={username}
                  error={errors.username}
                  onChange={(e) => setUsername(e.target.value)}
                />
                <Input
                  label="E-mail"
                  type="email"
                  autoComplete="email"
                  placeholder="ana@exemplo.com"
                  maxLength={254}
                  value={email}
                  error={errors.email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <div className="space-y-2">
                  <div className="relative">
                    <Input
                      label="Senha"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      maxLength={128}
                      value={password}
                      error={errors.password}
                      aria-describedby="password-hint"
                      className="pr-10"
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword ? 'Ocultar senha' : 'Mostrar senha'
                      }
                      aria-pressed={showPassword}
                      className="absolute right-1 top-[26px] flex size-9 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {!errors.password && (
                    <p
                      id="password-hint"
                      className="text-xs text-muted-foreground"
                    >
                      {PASSWORD_HINT}
                    </p>
                  )}
                </div>
                <div className="flex items-start gap-3">
                  <Checkbox
                    id="terms"
                    checked={accepted}
                    onCheckedChange={(v) => setAccepted(v === true)}
                    className="mt-0.5"
                  />
                  <label
                    htmlFor="terms"
                    className="cursor-pointer text-sm leading-snug"
                  >
                    Li e aceito os{' '}
                    <a
                      href="/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      className={legalLink}
                    >
                      Termos de Uso
                    </a>{' '}
                    e a{' '}
                    <a
                      href="/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className={legalLink}
                    >
                      Política de Privacidade
                    </a>
                    .
                  </label>
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  loading={loading}
                  disabled={!accepted}
                >
                  Criar conta
                </Button>
              </form>
              <p className="mt-6 text-center text-sm text-muted-foreground">
                Já tem conta?{' '}
                <Link
                  to="/login"
                  className="font-medium text-foreground underline underline-offset-4 hover:text-accent"
                >
                  Entrar
                </Link>
              </p>
            </>
          )}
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
