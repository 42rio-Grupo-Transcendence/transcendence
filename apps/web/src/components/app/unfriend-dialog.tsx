import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import type { Person } from '@/lib/social-data';

interface UnfriendDialogProps {
  person: Person | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (person: Person) => void;
}

export function UnfriendDialog({
  person,
  open,
  onOpenChange,
  onConfirm,
}: UnfriendDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {person && (
        <DialogContent className="top-auto bottom-0 w-full max-w-none translate-y-0 gap-0 rounded-b-none rounded-t-2xl border-x-0 border-b-0 p-5 pb-7 sm:bottom-auto sm:top-[50%] sm:w-[calc(100%-2rem)] sm:max-w-md sm:translate-y-[-50%] sm:rounded-xl sm:border sm:p-6 [&>button:last-child]:hidden">
          <div
            className="mx-auto mb-5 h-1 w-10 rounded-full bg-border sm:hidden"
            aria-hidden="true"
          />
          <div className="flex items-center gap-3">
            <Avatar name={person.fullName} src={person.avatar} size="lg" />
            <div>
              <p className="font-semibold">{person.fullName}</p>
              <p className="text-xs text-muted-foreground">{person.handle}</p>
            </div>
          </div>
          <DialogTitle className="mt-5 font-serif text-xl">
            Desfazer amizade com {person.name}?
          </DialogTitle>
          <DialogDescription className="mt-3 text-sm leading-6">
            Vocês deixam de ver o progresso um do outro e as mensagens diretas
            são fechadas. O histórico da conversa fica só leitura. Ela não é
            notificada.
          </DialogDescription>
          <div className="mt-6 grid gap-2">
            <Button
              type="button"
              variant="destructive"
              className="h-11 w-full"
              onClick={() => onConfirm(person)}
            >
              Desfazer amizade
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
