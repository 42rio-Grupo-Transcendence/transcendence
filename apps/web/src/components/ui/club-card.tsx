import {
  Users,
  Globe,
  LockKeyhole,
  Mail,
  ArrowRight,
  BookOpen,
  Film,
  Tv,
  Sparkles,
} from 'lucide-react';
import { Avatar } from './avatar';
import { Badge } from './badge';
import { Button } from './button';

type WorkType = 'Livro' | 'Filme' | 'Série' | 'Anime';

const workIcons = {
  Livro: BookOpen,
  Filme: Film,
  Série: Tv,
  Anime: Sparkles,
};

export function ClubCard({
  name,
  description,
  privacy,
  members,
  currentWork,
  currentType,
  creatorName,
  creatorAvatar,
  onAction,
  banner,
}: {
  name: string;
  description: string;
  privacy: 'Público' | 'Privado' | 'Por Convite';
  members: number;
  currentWork: string;
  currentType: WorkType;
  creatorName: string;
  creatorAvatar?: string;
  onAction: () => void;
  banner?: string;
}) {
  const PrivacyIcon =
    privacy === 'Público' ? Globe : privacy === 'Privado' ? LockKeyhole : Mail;
  const WorkIcon = workIcons[currentType];
  const action =
    privacy === 'Público'
      ? 'Entrar no clube'
      : privacy === 'Privado'
        ? 'Solicitar entrada'
        : 'Aceitar convite';

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="relative h-28 overflow-hidden">
        {banner ? (
          <img
            src={banner}
            alt=""
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="book-art h-full w-full" aria-hidden="true" />
        )}
        <Badge
          variant="outline"
          className="absolute left-4 top-4 bg-card/95 shadow-sm"
        >
          <PrivacyIcon size={11} />
          {privacy}
        </Badge>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h4 className="font-serif text-lg font-semibold leading-tight">
              {name}
            </h4>
            <span className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
              <Users size={12} /> {members} membros
            </span>
          </div>
        </div>
        <p className="mt-3 min-h-10 text-xs leading-5 text-muted-foreground">
          {description}
        </p>
        <div className="mt-4 flex items-center gap-2">
          <Avatar
            name={creatorName}
            {...(creatorAvatar ? { src: creatorAvatar } : {})}
            size="sm"
            className="size-7"
          />
          <p className="text-[10px] text-muted-foreground">
            Criado por{' '}
            <span className="font-medium text-foreground">@{creatorName}</span>
          </p>
        </div>
        <div className="my-5 flex items-center gap-3 rounded-lg border border-border bg-muted p-3 text-xs">
          <WorkIcon size={17} className="shrink-0 text-accent" />
          <div>
            <p className="mb-1 text-[10px] uppercase tracking-wider text-muted-foreground">
              Ciclo atual
            </p>
            <p className="font-medium">
              {currentType}: {currentWork}
            </p>
          </div>
        </div>
        <Button
          className="mt-auto w-full"
          variant={
            privacy === 'Público'
              ? 'primary'
              : privacy === 'Privado'
                ? 'outline'
                : 'secondary'
          }
          onClick={onAction}
        >
          {action}
          <ArrowRight />
        </Button>
      </div>
    </article>
  );
}
