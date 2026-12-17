import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft, Settings } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { useMyClubs } from '@/components/app/my-clubs-context';
import { PRIVACY_LABEL, getClubDetail, membersLabel } from '@/lib/club-data';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/clubs/$id_/settings')({
  head: ({ params }) => {
    const club = getClubDetail(params.id);
    const title = `${params.id.startsWith('novo-') ? 'Novo clube' : club.name} · Configurações · CommonRoom`;
    const description = 'Configurações demonstrativas do clube no CommonRoom.';
    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:type', content: 'website' },
        { name: 'twitter:card', content: 'summary' },
      ],
    };
  },
  component: ClubSettingsPage,
});

function ClubSettingsPage() {
  const { id } = Route.useParams();
  const { clubs } = useMyClubs();
  const created = clubs.find((item) => item.id === id)?.detail;
  const club = created ?? getClubDetail(id);

  if (id.startsWith('novo-') && !created) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-8">
        <h1 className="font-serif text-2xl font-semibold">
          Clube demonstrativo indisponível
        </h1>
        <p className="text-sm text-muted-foreground">
          Este clube existia apenas durante a navegação anterior.
        </p>
        <Link to="/clubs/new" className="text-sm underline">
          Criar novo clube
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-5 md:px-8 md:py-8">
      <Link
        to="/clubs/$id"
        params={{ id }}
        search={{ view: 'moderator' }}
        className="mb-6 hidden items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-primary/15 hover:text-foreground md:inline-flex"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Voltar ao clube
      </Link>
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-accent dark:text-primary">
          <Settings className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h1 className="font-serif text-3xl font-semibold">
            Configurações do clube
          </h1>
          <p className="text-sm text-muted-foreground">{club.name}</p>
        </div>
      </div>
      <section className="mt-7 space-y-3 rounded-xl border border-border bg-card p-5">
        <h2 className="font-semibold">Informações atuais</h2>
        <p className="text-sm text-muted-foreground">
          {PRIVACY_LABEL[club.privacy]} · {club.language} ·{' '}
          {membersLabel(club.members)}
        </p>
        <p className="text-sm leading-6 text-muted-foreground">
          {club.description}
        </p>
      </section>
      <p className="mt-5 rounded-xl border border-dashed border-border bg-card p-4 text-sm leading-6 text-muted-foreground">
        As configurações deste clube ainda serão construídas. Nenhuma alteração
        é salva nesta demonstração.
      </p>
      <Link
        to="/clubs/$id"
        params={{ id }}
        search={{ view: 'moderator' }}
        className={cn(buttonVariants({ variant: 'outline' }), 'mt-5 w-full')}
      >
        Voltar ao clube
      </Link>
    </div>
  );
}
