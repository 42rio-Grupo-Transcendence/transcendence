import { useState } from 'react';
import { toast } from 'sonner';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { PROFILE_DIRECTORY } from '@/lib/social-data';

export function ClubInviteDialog({
  clubId,
  clubName,
  open,
  onOpenChange,
}: {
  clubId: string;
  clubName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [invitations, setInvitations] = useState<{
    clubId: string;
    ids: string[];
  }>({
    clubId: '',
    ids: [],
  });
  const invited = invitations.clubId === clubId ? invitations.ids : [];

  const invite = (id: string, name: string) => {
    setInvitations((current) => ({
      clubId,
      ids: [...(current.clubId === clubId ? current.ids : []), id],
    }));
    toast.success(`Convite demonstrativo para ${name} em ${clubName}.`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">
            Convidar amigos
          </DialogTitle>
          <DialogDescription>
            Escolha pessoas da plataforma para convidar para {clubName}. Esta
            ação é apenas demonstrativa.
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-2" aria-label="Pessoas da plataforma">
          {PROFILE_DIRECTORY.map((person) => {
            const wasInvited = invited.includes(person.id);
            return (
              <li
                key={person.id}
                className="flex items-center gap-3 rounded-lg border border-border p-3"
              >
                <Avatar
                  name={person.name}
                  {...(person.avatar ? { src: person.avatar } : {})}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {person.fullName}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {person.handle}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={wasInvited ? 'ghost' : 'outline'}
                  disabled={wasInvited}
                  aria-label={
                    wasInvited
                      ? `Convite enviado para ${person.name}`
                      : `Convidar ${person.name}`
                  }
                  onClick={() => invite(person.id, person.name)}
                >
                  {wasInvited ? 'Convidado' : 'Convidar'}
                </Button>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
