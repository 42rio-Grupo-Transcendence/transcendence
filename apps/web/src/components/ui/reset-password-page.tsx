import { Link, useNavigate } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { Button, buttonVariants } from './button';
import { Input } from './input';
import { Checkbox } from './checkbox';
import { RecoveryFrame } from './recovery-frame';
import { PASSWORD_HINT } from '@/lib/register-rules';
import { resetPasswordSchema } from '@/lib/recovery-rules';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [expired, setExpired] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [errors, setErrors] = useState<{
    password?: string;
    confirmation?: string;
  }>({});

  function submit(event: FormEvent) {
    event.preventDefault();
    if (expired) return;
    const result = resetPasswordSchema.safeParse({ password, confirmation });
    if (!result.success) {
      const next: { password?: string; confirmation?: string } = {};
      for (const issue of result.error.issues) {
        if (issue.path[0] === 'password') next.password ??= issue.message;
        if (issue.path[0] === 'confirmation')
          next.confirmation ??= issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    toast.success('Senha redefinida com sucesso!', {
      description: 'Simulação: nenhuma senha foi alterada.',
    });
    void navigate({ to: '/login' });
  }
  const eyeClass =
    'absolute right-1 top-[26px] flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring';

  return (
    <RecoveryFrame
      title="Criar nova senha"
      subtitle="Escolha uma senha forte para voltar a acessar sua conta."
    >
      <label className="mt-6 flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
        <Checkbox
          checked={expired}
          onCheckedChange={(value) => {
            setExpired(value === true);
            setErrors({});
          }}
        />
        Simular link expirado
      </label>
      {expired ? (
        <div className="mt-5 space-y-4">
          <p
            role="alert"
            className="rounded-lg border border-border bg-primary/10 p-4 text-sm"
          >
            Este link de redefinição expirou ou já foi utilizado.
          </p>
          <Link
            to="/forgot-password"
            className={buttonVariants({ className: 'w-full', size: 'lg' })}
          >
            Solicitar novo link
          </Link>
        </div>
      ) : (
        <form noValidate onSubmit={submit} className="mt-5 space-y-5">
          <div>
            <div className="relative">
              <Input
                label="Nova senha"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                maxLength={128}
                value={password}
                error={errors.password}
                aria-describedby="password-hint"
                className="pr-10"
                onChange={(event) => {
                  setPassword(event.target.value);
                  setErrors({});
                }}
              />
              <button
                type="button"
                aria-label={
                  showPassword ? 'Ocultar nova senha' : 'Mostrar nova senha'
                }
                aria-pressed={showPassword}
                className={eyeClass}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <p
              id="password-hint"
              className="mt-2 text-xs text-muted-foreground"
            >
              {PASSWORD_HINT}
            </p>
          </div>
          <div className="relative">
            <Input
              label="Repetir senha"
              type={showConfirmation ? 'text' : 'password'}
              autoComplete="new-password"
              maxLength={128}
              value={confirmation}
              error={errors.confirmation}
              className="pr-10"
              onChange={(event) => {
                setConfirmation(event.target.value);
                setErrors({});
              }}
            />
            <button
              type="button"
              aria-label={
                showConfirmation
                  ? 'Ocultar senha repetida'
                  : 'Mostrar senha repetida'
              }
              aria-pressed={showConfirmation}
              className={eyeClass}
              onClick={() => setShowConfirmation(!showConfirmation)}
            >
              {showConfirmation ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          <Button type="submit" size="lg" className="w-full">
            Salvar e entrar
          </Button>
        </form>
      )}
    </RecoveryFrame>
  );
}
