import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, LockKeyhole } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { canDeleteAccount } from '@/lib/settings-rules';

export const Route = createFileRoute('/settings/delete-account')({
  head: () => ({
    meta: [
      { title: 'Excluir conta · CommonRoom' },
      {
        name: 'description',
        content:
          'Entenda a anonimização e confirme a exclusão da sua conta no CommonRoom.',
      },
      { property: 'og:title', content: 'Excluir conta · CommonRoom' },
      {
        property: 'og:description',
        content:
          'Exclusão irreversível com anonimização de posts e comentários.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: DeleteAccountPage,
});

function DeleteAccountPage() {
  const navigate = useNavigate();
  const [withoutActiveClubs, setWithoutActiveClubs] = useState(false);
  const [password, setPassword] = useState('');
  const ownsActiveClub = !withoutActiveClubs;
  const allowed = canDeleteAccount({ ownsActiveClub, password });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!allowed) return;
    toast.success('Conta anonimizada neste exemplo', {
      description: 'Nenhum dado foi apagado de verdade.',
    });
    void navigate({ to: '/' });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-2xl items-center px-4">
          <Link
            to="/settings"
            className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-sm font-medium transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4" aria-hidden="true" /> Excluir conta
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl px-5 py-7 sm:py-10">
        <h1 className="sr-only">Excluir conta</h1>
        <div className="rounded-2xl border-border bg-card sm:border sm:p-7">
          <section aria-labelledby="before-delete-title">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2
                id="before-delete-title"
                className="font-serif text-xl font-semibold"
              >
                Antes de excluir
              </h2>
              <div className="flex items-center gap-2">
                <Switch
                  id="simulate-without-clubs"
                  checked={withoutActiveClubs}
                  onCheckedChange={setWithoutActiveClubs}
                  aria-label="Simular sem clubes ativos"
                />
                <Label
                  htmlFor="simulate-without-clubs"
                  className="cursor-pointer text-xs"
                >
                  Simular sem clubes ativos
                </Label>
              </div>
            </div>

            {ownsActiveClub && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-destructive/50 bg-destructive/5 p-4"
              >
                <div className="flex items-start gap-3">
                  <LockKeyhole
                    className="mt-0.5 size-5 shrink-0 text-destructive"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="text-sm font-semibold text-destructive">
                      Você é dono de 1 clube ativo
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      Transfira a posse de “Leitores de Duna” ou exclua o clube
                      para continuar.
                    </p>
                  </div>
                </div>
                <a
                  href="/clubs/leitores-de-duna/members"
                  className={buttonVariants({
                    variant: 'outline',
                    className: 'mt-4 w-full',
                  })}
                >
                  Ir para Membros
                </a>
              </div>
            )}
          </section>

          <section aria-labelledby="delete-consequences-title" className="mt-8">
            <h2
              id="delete-consequences-title"
              className="font-serif text-xl font-semibold"
            >
              O que acontece
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
              <li>Seus dados pessoais são apagados.</li>
              <li>
                Posts e comentários ficam como{' '}
                <span className="text-foreground">“Usuário excluído”</span>.
              </li>
              <li>Não dá para desfazer.</li>
            </ul>
          </section>

          <form onSubmit={submit} className="mt-8" noValidate>
            <Input
              label="Digite sua senha para confirmar"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="Sua senha"
            />
            <Button
              type="submit"
              variant="destructive"
              disabled={!allowed}
              className="mt-6 h-11 w-full"
            >
              Excluir minha conta
            </Button>
            <Link
              to="/settings"
              className={buttonVariants({
                variant: 'ghost',
                className: 'mt-3 h-11 w-full hover:bg-primary/15',
              })}
            >
              Cancelar
            </Link>
            <p className="mt-4 text-center text-[11px] leading-relaxed text-muted-foreground">
              Demonstração: a confirmação não exclui uma conta real.
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
