import { createFileRoute, Link } from '@tanstack/react-router';
import { BookOpen } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { useMyClubs } from '@/components/app/my-clubs-context';
import { referenceMedia } from '@/lib/create-club-rules';
import { getClubDetail } from '@/lib/club-data';

export const Route = createFileRoute('/clubs/$id_/cycles/new')({
  validateSearch: (s: Record<string, unknown>): { mediaId?: string } =>
    referenceMedia(s['mediaId']) ? { mediaId: String(s['mediaId']) } : {},
  head: () => ({
    meta: [
      { title: 'Abrir primeiro ciclo · CommonRoom' },
      {
        name: 'description',
        content:
          'Próximo passo demonstrativo para abrir o primeiro ciclo do clube.',
      },
      { property: 'og:title', content: 'Abrir primeiro ciclo · CommonRoom' },
      {
        property: 'og:description',
        content: 'A obra de referência acompanha o próximo passo do clube.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: NewCyclePage,
});

function NewCyclePage() {
  const { id } = Route.useParams();
  const { mediaId } = Route.useSearch();
  const { clubs } = useMyClubs();
  const created = clubs.find((item) => item.id === id)?.detail;
  const club = created ?? getClubDetail(id);
  const media = referenceMedia(mediaId);
  if (id.startsWith('novo-') && !created)
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-8">
        <h1 className="font-serif text-2xl">
          Clube demonstrativo indisponível
        </h1>
        <p className="text-sm text-muted-foreground">
          O clube desapareceu ao recarregar. Crie outro exemplo para continuar.
        </p>
        <Link to="/clubs/new" className="underline">
          Criar novo clube
        </Link>
      </div>
    );
  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-8 md:px-8">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Próximo passo · Provisório
      </p>
      <h1 className="font-serif text-3xl font-semibold">
        Abrir primeiro ciclo
      </h1>
      <p className="text-sm text-muted-foreground">{club.name}</p>
      {media ? (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
          <img
            src={media.cover}
            alt={`Capa de ${media.title}`}
            width={48}
            height={72}
            fetchPriority="high"
            className="h-18 w-12 rounded-md object-cover"
          />
          <div>
            <p className="text-xs text-muted-foreground">Obra selecionada</p>
            <p className="font-semibold">{media.title}</p>
            <p className="text-sm text-muted-foreground">
              {media.by} · {media.kind}
            </p>
          </div>
        </div>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <BookOpen className="size-4" aria-hidden />
          Nenhuma obra selecionada por enquanto.
        </p>
      )}
      <p className="rounded-xl border border-dashed border-border bg-card p-4 text-sm leading-6 text-muted-foreground">
        O formulário de abertura de ciclo ainda não está disponível. Nenhum
        ciclo foi criado; a obra escolhida já acompanha este próximo passo
        demonstrativo.
      </p>
      <Link
        to="/clubs/$id"
        params={{ id }}
        search={{ view: 'moderator' }}
        className={buttonVariants({ variant: 'outline' })}
      >
        Voltar ao clube
      </Link>
    </div>
  );
}
