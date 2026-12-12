import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/lib/api';
import { setSession } from '@/lib/session';
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  KeyRound,
  LogOut,
  Scale,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { validateAccount, type AccountErrors } from '@/lib/settings-rules';

export const Route = createFileRoute('/settings_')({
  head: () => ({
    meta: [
      { title: 'Configurações · CommonRoom' },
      {
        name: 'description',
        content:
          'Gerencie perfil, conta, privacidade e notificações no CommonRoom.',
      },
      { property: 'og:title', content: 'Configurações · CommonRoom' },
      {
        property: 'og:description',
        content: 'Preferências da sua conta e atalhos para as páginas legais.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: SettingsPage,
});

type SettingsDialog = 'account' | 'privacy' | 'notifications' | null;

const SETTING_ROW =
  'flex w-full items-center gap-4 px-4 py-4 text-left transition-colors hover:bg-primary/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:px-5';

function SettingContent({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
}) {
  return (
    <>
      <Icon
        className="size-5 shrink-0 text-accent dark:text-primary"
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        {description && (
          <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
            {description}
          </span>
        )}
      </span>
      <ChevronRight
        className="size-4 shrink-0 text-muted-foreground"
        aria-hidden="true"
      />
    </>
  );
}

function NotificationToggle({
  id,
  label,
  checked,
  onCheckedChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-border px-3 py-3">
      <Label htmlFor={id} className="cursor-pointer text-sm">
        {label}
      </Label>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

function SettingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<SettingsDialog>(null);
  const [email, setEmail] = useState('ana@exemplo.com');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [accountErrors, setAccountErrors] = useState<AccountErrors>({});
  const [progressVisibility, setProgressVisibility] = useState('Amigos');
  const [friendRequests, setFriendRequests] = useState('Todos');
  const [notifications, setNotifications] = useState({
    polls: true,
    checkpoints: true,
    messages: true,
    moderation: true,
  });

  const closeDialog = () => setDialog(null);
  const saveAccount = (event: FormEvent) => {
    event.preventDefault();
    const errors = validateAccount(email, currentPassword, newPassword);
    setAccountErrors(errors);
    if (Object.keys(errors).length > 0) return;
    closeDialog();
    toast.success('Conta atualizada neste exemplo', {
      description: 'Nenhuma alteração foi salva permanentemente.',
    });
  };

  const signOut = async () => {
    try {
      await authApi.logout();
    } catch {
      // Even if the API call fails, forget the local session and leave.
    }
    setSession(queryClient, null);
    queryClient.removeQueries({
      predicate: (q) => q.queryKey[0] !== 'session',
    });
    toast('Você saiu da conta');
    await navigate({ to: '/' });
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-5 md:px-8 md:py-8">
      <Link
        to="/u/$username"
        params={{ username: 'me' }}
        className="mb-5 hidden w-fit items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:inline-flex"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Perfil
      </Link>
      <h1 className="sr-only md:mb-6 md:block md:font-serif md:text-3xl md:font-semibold md:not-sr-only">
        Configurações
      </h1>

      <section
        aria-label="Preferências"
        className="overflow-hidden rounded-xl border border-border bg-card"
      >
        <Link to="/settings/profile" className={SETTING_ROW}>
          <SettingContent
            icon={UserRound}
            title="Perfil"
            description="Nome, foto, bio e interesses"
          />
        </Link>
        <button
          type="button"
          onClick={() => setDialog('account')}
          className={`${SETTING_ROW} border-t`}
        >
          <SettingContent
            icon={KeyRound}
            title="Conta"
            description="E-mail e senha"
          />
        </button>
        <button
          type="button"
          onClick={() => setDialog('privacy')}
          className={`${SETTING_ROW} border-t`}
        >
          <SettingContent
            icon={ShieldCheck}
            title="Privacidade"
            description="Quem vê seu progresso e quem pode te adicionar"
          />
        </button>
        <button
          type="button"
          onClick={() => setDialog('notifications')}
          className={`${SETTING_ROW} border-t`}
        >
          <SettingContent
            icon={Bell}
            title="Notificações"
            description="Polls, checkpoints, mensagens, moderação"
          />
        </button>
        <Link to="/privacy" className={`${SETTING_ROW} border-t`}>
          <SettingContent icon={ShieldCheck} title="Política de Privacidade" />
        </Link>
        <Link to="/terms" className={`${SETTING_ROW} border-t`}>
          <SettingContent icon={Scale} title="Termos de Uso" />
        </Link>
      </section>

      <div className="mt-8">
        <Button
          type="button"
          variant="secondary"
          onClick={() => void signOut()}
          className="h-11 w-full"
        >
          <LogOut aria-hidden="true" /> Sair da conta
        </Button>
        <Link
          to="/settings/delete-account"
          className="mx-auto mt-5 block w-fit rounded-md px-3 py-2 text-sm font-medium text-destructive underline-offset-4 transition-colors hover:bg-destructive/10 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          Excluir conta
        </Link>
        <p className="mt-5 text-center text-[11px] leading-relaxed text-muted-foreground">
          Demonstração: preferências e alterações de conta não são salvas.
        </p>
      </div>

      <Dialog
        open={dialog === 'account'}
        onOpenChange={(open) => !open && closeDialog()}
      >
        <DialogContent>
          <DialogTitle className="font-serif">Conta</DialogTitle>
          <DialogDescription>
            Altere seu e-mail ou defina uma nova senha. Para manter a senha,
            deixe os dois campos de senha vazios.
          </DialogDescription>
          <form onSubmit={saveAccount} noValidate className="space-y-4">
            <Input
              label="E-mail"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              error={accountErrors.email}
              autoComplete="email"
            />
            <Input
              label="Senha atual"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              error={accountErrors.currentPassword}
              autoComplete="current-password"
            />
            <Input
              label="Nova senha"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              error={accountErrors.newPassword}
              autoComplete="new-password"
            />
            <Button type="submit" className="h-11 w-full">
              Salvar alterações
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialog === 'privacy'}
        onOpenChange={(open) => !open && closeDialog()}
      >
        <DialogContent>
          <DialogTitle className="font-serif">Privacidade</DialogTitle>
          <DialogDescription>
            Escolha quem pode acompanhar seu progresso e enviar pedidos de
            amizade.
          </DialogDescription>
          <div className="space-y-2">
            <Label htmlFor="settings-progress-privacy">
              Quem vê meu progresso
            </Label>
            <Select
              value={progressVisibility}
              onValueChange={setProgressVisibility}
            >
              <SelectTrigger id="settings-progress-privacy" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['Todos', 'Amigos', 'Apenas eu'].map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="settings-friend-requests">
              Quem pode me adicionar
            </Label>
            <Select value={friendRequests} onValueChange={setFriendRequests}>
              <SelectTrigger id="settings-friend-requests" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {['Todos', 'Amigos de amigos', 'Ninguém'].map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button type="button" onClick={closeDialog} className="h-11 w-full">
            Concluir
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialog === 'notifications'}
        onOpenChange={(open) => !open && closeDialog()}
      >
        <DialogContent>
          <DialogTitle className="font-serif">Notificações</DialogTitle>
          <DialogDescription>
            Ative somente os alertas que você quer receber neste exemplo.
          </DialogDescription>
          <div className="space-y-3">
            <NotificationToggle
              id="notify-polls"
              label="Polls"
              checked={notifications.polls}
              onCheckedChange={(checked) =>
                setNotifications((current) => ({ ...current, polls: checked }))
              }
            />
            <NotificationToggle
              id="notify-checkpoints"
              label="Checkpoints"
              checked={notifications.checkpoints}
              onCheckedChange={(checked) =>
                setNotifications((current) => ({
                  ...current,
                  checkpoints: checked,
                }))
              }
            />
            <NotificationToggle
              id="notify-messages"
              label="Mensagens"
              checked={notifications.messages}
              onCheckedChange={(checked) =>
                setNotifications((current) => ({
                  ...current,
                  messages: checked,
                }))
              }
            />
            <NotificationToggle
              id="notify-moderation"
              label="Moderação"
              checked={notifications.moderation}
              onCheckedChange={(checked) =>
                setNotifications((current) => ({
                  ...current,
                  moderation: checked,
                }))
              }
            />
          </div>
          <Button type="button" onClick={closeDialog} className="h-11 w-full">
            Concluir
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
