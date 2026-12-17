import { useState } from 'react';
import {
  LockKeyhole,
  LockKeyholeOpen,
  Minus,
  Plus,
  AlertTriangle,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { Checkpoint } from '@/lib/cycle-data';
import {
  clampProgress,
  progressPreview,
  type ProgressUnit,
} from '@/lib/progress-rules';

interface UpdateProgressDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  current: number;
  total: number;
  checkpoints?: Checkpoint[];
  unidade?: ProgressUnit;
  onSave: (value: number, completed: boolean) => void;
}
export function UpdateProgressDialog({
  open,
  onOpenChange,
  ...props
}: UpdateProgressDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && <ProgressEditor {...props} onOpenChange={onOpenChange} />}
    </Dialog>
  );
}
function ProgressEditor({
  title,
  current,
  total,
  checkpoints = [],
  unidade = 'capitulo',
  onSave,
  onOpenChange,
}: Omit<UpdateProgressDialogProps, 'open'>) {
  const max = unidade === 'filme' ? 1 : unidade === 'percentual' ? 100 : total;
  const [draft, setDraft] = useState(() => clampProgress(current, max));
  const preview =
    unidade === 'capitulo'
      ? progressPreview(current, draft, checkpoints, title)
      : {
          kind: draft < current ? 'warning' : 'waiting',
          text:
            unidade === 'filme'
              ? draft
                ? 'Ao salvar como Assistido, você libera o checkpoint Pós-filme.'
                : 'O checkpoint Pós-filme libera ao marcar Assistido.'
              : 'Os checkpoints acompanham o progresso informado neste ciclo.',
        };
  const Icon =
    preview.kind === 'unlock'
      ? LockKeyholeOpen
      : preview.kind === 'warning'
        ? AlertTriangle
        : LockKeyhole;
  const label =
    unidade === 'percentual'
      ? 'Percentual'
      : unidade === 'episodio'
        ? 'Episódio'
        : 'Capítulo';
  return (
    <DialogContent className="top-auto bottom-0 max-h-[calc(100dvh-2rem)] w-full max-w-none translate-y-0 gap-0 overflow-y-auto rounded-b-none rounded-t-2xl border-x-0 border-b-0 p-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] md:bottom-auto md:top-[50%] md:w-[calc(100%-2rem)] md:max-w-md md:translate-y-[-50%] md:rounded-xl md:border md:p-6 [&>button:last-child]:hidden">
      <div
        className="mx-auto mb-4 h-1 w-10 rounded-full bg-border md:hidden"
        aria-hidden="true"
      />
      <DialogTitle className="font-serif text-xl font-semibold">
        Atualizar progresso
      </DialogTitle>
      <DialogDescription className="mt-2 text-xs">
        {title} · progresso deste ciclo
      </DialogDescription>
      {unidade === 'filme' ? (
        <RadioGroup
          value={draft ? 'watched' : 'new'}
          onValueChange={(value) => setDraft(value === 'watched' ? 1 : 0)}
          aria-label="Progresso do filme"
          className="mt-6 grid grid-cols-2 gap-3"
        >
          {[
            { value: 'new', label: 'Não iniciado' },
            { value: 'watched', label: 'Assistido' },
          ].map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-border p-3 text-sm"
            >
              <RadioGroupItem value={option.value} aria-label={option.label} />
              {option.label}
            </label>
          ))}
        </RadioGroup>
      ) : (
        <div className="mt-6 flex items-center justify-between gap-4">
          <span className="text-sm">{label}</span>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              aria-label="Diminuir progresso"
              disabled={draft === 0}
              onClick={() => setDraft((value) => clampProgress(value - 1, max))}
              className="size-11 hover:bg-primary/15 hover:text-foreground"
            >
              <Minus />
            </Button>
            <output
              aria-label={`${label} selecionado`}
              aria-live="polite"
              className="min-w-8 text-center text-lg font-semibold tabular-nums"
            >
              {draft}
              {unidade === 'percentual' ? '%' : ''}
            </output>
            <Button
              variant="outline"
              size="icon"
              aria-label="Aumentar progresso"
              disabled={draft === max}
              onClick={() => setDraft((value) => clampProgress(value + 1, max))}
              className="size-11 hover:bg-primary/15 hover:text-foreground"
            >
              <Plus />
            </Button>
          </div>
        </div>
      )}
      <div
        role="status"
        className={`mt-5 flex items-start gap-3 rounded-lg border p-3 text-sm leading-5 ${preview.kind === 'unlock' ? 'border-primary/50 bg-primary/10' : 'border-border bg-muted'}`}
      >
        <Icon
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-accent dark:text-primary"
        />
        <p>{preview.text}</p>
      </div>
      <Button
        className="mt-4 h-11 w-full"
        onClick={() => onSave(draft, draft === max)}
      >
        Salvar progresso
      </Button>
      <div className="mt-3 flex items-center justify-between gap-2 text-sm">
        <button
          className="rounded-md px-2 py-2 text-accent underline underline-offset-4 hover:bg-primary/15 dark:text-primary"
          onClick={() => onSave(max, true)}
        >
          Marcar como concluído
        </button>
        <button
          className="rounded-md px-2 py-2 text-muted-foreground underline underline-offset-4 hover:bg-primary/15 hover:text-foreground"
          onClick={() => onOpenChange(false)}
        >
          Cancelar
        </button>
      </div>
      <p className="mt-2 text-center text-[10px] text-muted-foreground">
        Exemplo · progresso e histórico reiniciam ao recarregar.
      </p>
    </DialogContent>
  );
}
