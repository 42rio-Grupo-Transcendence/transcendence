import { createFileRoute, Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RecoveryFrame } from '@/components/ui/recovery-frame';
import { recoveryEmailSchema } from '@/lib/recovery-rules';

export const Route = createFileRoute('/forgot-password')({
  head: () => ({
    meta: [
      { title: 'Esqueceu a senha? · CommonRoom' },
      {
        name: 'description',
        content: 'Solicite um link para criar uma nova senha no CommonRoom.',
      },
      { property: 'og:title', content: 'Esqueceu a senha? · CommonRoom' },
      {
        property: 'og:description',
        content: 'Solicite um link para criar uma nova senha no CommonRoom.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);
  function submit(event: FormEvent) {
    event.preventDefault();
    const result = recoveryEmailSchema.safeParse(email);
    setError(result.success ? undefined : result.error.issues[0]?.message);
    setSent(result.success);
  }
  return (
    <RecoveryFrame
      title="Esqueceu a senha?"
      subtitle="Informe seu e-mail. Se houver uma conta, enviamos um link para criar uma nova senha."
    >
      <form noValidate onSubmit={submit} className="mt-6 space-y-5">
        <Input
          label="E-mail"
          type="email"
          autoComplete="email"
          placeholder="ana@exemplo.com"
          maxLength={255}
          value={email}
          error={error}
          onChange={(event) => {
            setEmail(event.target.value);
            setSent(false);
            setError(undefined);
          }}
        />
        <Button type="submit" size="lg" className="w-full">
          Enviar link
        </Button>
      </form>
      {sent && (
        <div className="mt-4 space-y-4">
          <div
            role="status"
            className="rounded-lg border border-primary/30 bg-primary/10 p-4 text-sm"
          >
            <strong>Pronto.</strong> Se o e-mail estiver cadastrado, o link
            chega em alguns minutos e vale por 30 minutos.
          </div>
          <Link
            to="/reset-password/$token"
            params={{ token: 'demo-token' }}
            className="block text-xs text-accent underline-offset-4 hover:underline dark:text-primary"
          >
            Simular abertura do link do e-mail →
          </Link>
        </div>
      )}
    </RecoveryFrame>
  );
}
