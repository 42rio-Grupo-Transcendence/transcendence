import {
  LockKeyhole,
  MessageCircle,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { Button } from './button';
import { Badge } from './badge';
export type SpoilerCardProps = { checkpoint: string; comments: number } & (
  | { locked: true }
  | { locked: false; title: string; author: string; onRead: () => void }
);
export function SpoilerCard(props: SpoilerCardProps) {
  if (props.locked)
    return (
      <article className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-primary/60 bg-primary/5 p-5 text-center">
        <span className="flex size-9 items-center justify-center rounded-full bg-primary/15 text-accent">
          <LockKeyhole size={17} />
        </span>
        <div>
          <h4 className="text-sm font-medium">Discussão bloqueada</h4>
          <p className="mt-1 text-xs text-muted-foreground">
            Libera no {props.checkpoint} • {props.comments} comentários
          </p>
        </div>
        <p className="text-[10px] text-muted-foreground">
          Cada história tem seu tempo. Sem spoilers por aqui.
        </p>
      </article>
    );
  return (
    <article className="min-h-40 rounded-xl border border-border bg-card p-5">
      <div className="mb-3 flex items-center justify-between">
        <Badge variant="active">
          <ShieldCheck size={12} /> Liberado para você
        </Badge>
        <Badge variant="outline">{props.checkpoint}</Badge>
      </div>
      <h4 className="font-serif text-lg">{props.title}</h4>
      <p className="mt-1 text-xs text-muted-foreground">Por {props.author}</p>
      <div className="mt-4 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <MessageCircle size={13} />
          {props.comments} comentários
        </span>
        <Button variant="ghost" size="sm" onClick={props.onRead}>
          Ler discussão <ArrowRight />
        </Button>
      </div>
    </article>
  );
}
