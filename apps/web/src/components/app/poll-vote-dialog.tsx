import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  getPollResults,
  isPollOptionId,
  type PollOptionId,
} from '@/lib/poll-data';
import { cn } from '@/lib/utils';

interface PollVoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selected: PollOptionId;
  onSelect: (option: PollOptionId) => void;
  vote: PollOptionId | null;
  onVote: () => void;
}

export function PollVoteDialog({
  open,
  onOpenChange,
  selected,
  onSelect,
  vote,
  onVote,
}: PollVoteDialogProps) {
  const results = getPollResults(vote);
  const changed = vote !== null && selected !== vote;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-auto bottom-0 max-h-[calc(100dvh-2rem)] w-full max-w-none translate-y-0 gap-0 overflow-y-auto rounded-b-none rounded-t-2xl border-x-0 border-b-0 p-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:bottom-auto sm:top-[50%] sm:w-[calc(100%-2rem)] sm:max-w-md sm:translate-y-[-50%] sm:rounded-xl sm:border sm:p-6 [&>button:last-child]:hidden">
        <div
          className="mx-auto mb-4 h-1 w-10 rounded-full bg-border sm:hidden"
          aria-hidden="true"
        />
        <div className="flex items-start justify-between gap-4">
          <DialogDescription className="text-xs leading-5">
            Sci-Fi After Dark · fecha em 14 de dezembro
          </DialogDescription>
          <DialogClose className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
            Fechar
          </DialogClose>
        </div>
        <DialogTitle className="mt-1 font-serif text-xl font-semibold">
          Qual o próximo título?
        </DialogTitle>

        <RadioGroup
          value={selected}
          onValueChange={(value) => {
            if (isPollOptionId(value)) onSelect(value);
          }}
          aria-label="Opções da poll"
          className="mt-5 gap-3"
        >
          {results.options.map((option) => (
            <label
              key={option.id}
              htmlFor={`poll-option-${option.id}`}
              className={cn(
                'block cursor-pointer rounded-xl border bg-card p-3 transition-colors hover:border-primary hover:bg-primary/5',
                selected === option.id
                  ? 'border-primary bg-primary/10'
                  : 'border-border',
              )}
            >
              <div className="flex items-center gap-3">
                <RadioGroupItem
                  id={`poll-option-${option.id}`}
                  value={option.id}
                  aria-label={option.title}
                />
                <img
                  src={option.cover}
                  alt={`Capa ilustrada de ${option.title}`}
                  width={44}
                  height={66}
                  className="aspect-[2/3] w-11 shrink-0 rounded-md border border-border object-cover"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{option.title}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {option.author} · Livro
                  </span>
                </span>
              </div>
              {vote && (
                <div
                  className="mt-3 space-y-1.5"
                  aria-label={`Resultado de ${option.title}`}
                >
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium">{option.percent}%</span>
                    <span className="text-muted-foreground">
                      {option.votes} votos
                    </span>
                  </div>
                  <Progress
                    value={option.percent}
                    aria-label={`${option.percent}% para ${option.title}`}
                    className="h-1.5 bg-border"
                  />
                </div>
              )}
            </label>
          ))}
        </RadioGroup>

        <p className="mt-4 text-xs leading-5 text-muted-foreground">
          Você pode mudar o voto até a poll fechar. Resultados aparecem depois
          do seu voto.
        </p>
        <Button
          type="button"
          className="mt-4 h-11 w-full"
          disabled={vote !== null && !changed}
          onClick={onVote}
        >
          {vote ? 'Alterar voto' : 'Votar'}
        </Button>
        <a
          href="/clubs/sci-fi-after-dark/polls"
          onClick={() => onOpenChange(false)}
          className="mt-3 block rounded-md px-2 py-2 text-center text-sm font-medium text-accent underline-offset-4 transition-colors hover:bg-primary/10 hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring dark:text-primary"
        >
          Ver poll no clube e propor um título
        </a>
      </DialogContent>
    </Dialog>
  );
}
