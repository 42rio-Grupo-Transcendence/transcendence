import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  LockKeyhole,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { CycleProgressDialog } from '@/components/app/cycle-progress-dialog';
import { useProgress } from '@/components/app/progress-context';
import { Modal } from '@/components/ui/modal';
import { ProgressBar } from '@/components/ui/progress-bar';
import {
  FILM_CHECKPOINTS,
  STATUS_LABEL,
  getCycleDetail,
  isCheckpointUnlocked,
  progressPercent,
} from '@/lib/cycle-data';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/clubs/$id_/cycles/$cid')({
  head: ({ params }) => {
    const c = getCycleDetail(params.id, params.cid);
    const title = `Ciclo ${c.title} · ${c.clubName} · CommonRoom`;
    const description = `Progresso, checkpoints e cronograma do ciclo de ${c.title} no ${c.clubName}.`;
    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:type', content: 'article' },
        { name: 'twitter:card', content: 'summary_large_image' },
      ],
    };
  },
  component: CyclePage,
});

const PEOPLE = [
  { name: 'Ana', src: '/images/ana.jpg' },
  { name: 'Leo', src: '/images/leo.jpg' },
  { name: 'Bia' },
  { name: 'Caio' },
  { name: 'Duda' },
];

function CyclePage() {
  const { id, cid } = Route.useParams();
  const cycle = getCycleDetail(id, cid);
  const [joined, setJoined] = useState(true);
  const { values, save: saveProgress } = useProgress();
  const chapter = values[`${cycle.clubId}/${cycle.id}`] ?? 0;
  const [draft, setDraft] = useState(8);
  const [mode, setMode] = useState<'progress' | 'join' | 'leave' | null>(null);
  const isFilm = cycle.unit === 'film';
  const rowCls = 'flex items-center gap-3 rounded-xl border p-4';

  const openPicker = (m: 'progress' | 'join') => {
    setDraft(m === 'join' ? 1 : chapter);
    setMode(m);
  };
  const save = () => {
    saveProgress(
      `${cycle.clubId}/${cycle.id}`,
      cycle.id,
      draft,
      cycle.totalChapters,
    );
    if (mode === 'join') {
      setJoined(true);
      toast.success('Você entrou no ciclo (exemplo)');
    }
    setMode(null);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-5 md:px-8 md:py-8">
      <Link
        to="/clubs/$id"
        params={{ id: cycle.clubId }}
        className="hidden w-fit items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:inline-flex"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Voltar para{' '}
        {cycle.clubName}
      </Link>

      <section aria-labelledby="cycle-title" className="flex gap-4">
        <img
          src={cycle.cover}
          alt={`Capa de ${cycle.title}`}
          width={96}
          height={144}
          className="aspect-[2/3] w-24 shrink-0 rounded-lg border border-border object-cover sm:w-28"
        />
        <div className="min-w-0 space-y-2">
          <h1 id="cycle-title" className="font-serif text-3xl font-semibold">
            {cycle.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            {cycle.clubName} · unidade: {isFilm ? 'filme' : 'capítulo'}
          </p>
          <span
            className={cn(
              'inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider',
              cycle.status === 'active'
                ? 'border-primary bg-primary/15 text-accent dark:text-primary'
                : 'border-border text-muted-foreground',
            )}
          >
            {STATUS_LABEL[cycle.status]}
          </span>
        </div>
      </section>

      <section
        aria-label="Seu progresso"
        className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-sm"
      >
        {joined ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">Seu progresso</span>
              <span className="font-serif text-lg font-semibold text-accent dark:text-primary">
                Cap. {chapter}
              </span>
            </div>
            <ProgressBar
              value={progressPercent(chapter, cycle.totalChapters)}
              label={`${chapter} de ${cycle.totalChapters} capítulos`}
            />
            <Button
              type="button"
              className="h-11 w-full"
              onClick={() => openPicker('progress')}
            >
              Atualizar progresso
            </Button>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Você é membro do clube, mas ainda não participa deste ciclo.
            </p>
            <Button
              type="button"
              className="h-11 w-full"
              onClick={() => openPicker('join')}
            >
              Participar do ciclo
            </Button>
          </>
        )}
      </section>

      <section aria-labelledby="cp-title">
        <h2 id="cp-title" className="font-serif text-xl font-semibold">
          Checkpoints
        </h2>
        <ul className="mt-3 space-y-3">
          {isFilm
            ? FILM_CHECKPOINTS.map((cp) => (
                <li
                  key={cp.id}
                  className={cn(
                    rowCls,
                    cp.locked
                      ? 'border-dashed border-border bg-muted/60 text-muted-foreground'
                      : 'border-border bg-card',
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{cp.title}</span>
                    <span className="text-sm">{cp.note}</span>
                  </span>
                  {cp.locked && (
                    <LockKeyhole
                      className="size-4 shrink-0"
                      aria-label="Bloqueado"
                    />
                  )}
                </li>
              ))
            : cycle.checkpoints.map((cp) => {
                const open = joined && isCheckpointUnlocked(cp, chapter);
                return (
                  <li key={cp.id}>
                    {open ? (
                      // Plain anchor: PRG-02 checkpoint route is not built yet.
                      <a
                        href={`/clubs/${cycle.clubId}/cycles/${cycle.id}/checkpoints/${cp.id}`}
                        className={cn(
                          rowCls,
                          'group border-border bg-card transition-colors hover:border-primary',
                        )}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">
                            {cp.title}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            Liberado · {cp.unlockedNote}
                          </span>
                        </span>
                        <ChevronRight
                          className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </a>
                    ) : (
                      <div
                        className={cn(
                          rowCls,
                          'border-dashed border-border bg-border/40 text-muted-foreground',
                        )}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-foreground/70">
                            {cp.title}
                          </span>
                          <span className="text-sm">
                            Libera ao chegar no Cap. {cp.from}
                          </span>
                        </span>
                        <LockKeyhole
                          className="size-4 shrink-0"
                          aria-label="Bloqueado"
                        />
                      </div>
                    )}
                  </li>
                );
              })}
        </ul>
      </section>

      <section aria-labelledby="sched-title">
        <h2 id="sched-title" className="font-serif text-xl font-semibold">
          Cronograma
        </h2>
        <dl className="mt-3 divide-y divide-border rounded-xl border border-border bg-card px-4">
          {cycle.schedule.map((s) => (
            <div
              key={s.label}
              className="flex items-center justify-between gap-4 py-3 text-sm"
            >
              <dt className="text-muted-foreground">{s.label}</dt>
              <dd className="text-right font-semibold">{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2" aria-hidden="true">
            {PEOPLE.map((p) =>
              p.src ? (
                <img
                  key={p.name}
                  src={p.src}
                  alt=""
                  width={32}
                  height={32}
                  className="size-8 rounded-full border-2 border-background object-cover"
                />
              ) : (
                <span
                  key={p.name}
                  className="flex size-8 items-center justify-center rounded-full border-2 border-background bg-secondary text-xs font-semibold text-secondary-foreground"
                >
                  {p.name[0]}
                </span>
              ),
            )}
          </div>
          {/* Plain anchor: CYC-04 participants route is not built yet. */}
          <a
            href={`/clubs/${cycle.clubId}/cycles/${cycle.id}/participants`}
            className="text-sm font-medium underline-offset-4 hover:text-accent hover:underline dark:hover:text-primary"
          >
            Ver participantes
          </a>
        </div>
        {joined && (
          <button
            type="button"
            onClick={() => setMode('leave')}
            className="rounded-md px-2 py-1 text-sm text-muted-foreground underline-offset-4 transition-colors hover:bg-destructive/10 hover:text-destructive hover:underline"
          >
            Abandonar ciclo
          </button>
        )}
      </footer>

      <CycleProgressDialog
        open={mode === 'progress'}
        onOpenChange={(o) => !o && setMode(null)}
        cycle={cycle}
      />

      <Modal
        open={mode === 'join'}
        onOpenChange={(o) => !o && setMode(null)}
        title="Participar do ciclo"
        description={`Em qual capítulo de ${cycle.title} você está? (exemplo, não é salvo)`}
      >
        <div className="space-y-4">
          {mode === 'join' && (
            <p className="flex gap-2 rounded-lg border border-primary/50 bg-primary/10 p-3 text-sm">
              <AlertTriangle
                className="mt-0.5 size-4 shrink-0 text-accent dark:text-primary"
                aria-hidden="true"
              />
              Os checkpoints liberam conforme seu progresso. Informe o capítulo
              real para não ver spoilers.
            </p>
          )}
          <label className="block space-y-2 text-sm">
            <span>
              Capítulo atual: <strong>{draft}</strong> de {cycle.totalChapters}
            </span>
            <input
              type="range"
              min={1}
              max={cycle.totalChapters}
              value={draft}
              onChange={(e) => setDraft(Number(e.target.value))}
              className="w-full cursor-pointer accent-[var(--primary)]"
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setMode(null)}>
              Cancelar
            </Button>
            <Button onClick={save}>
              {mode === 'join' ? 'Participar' : 'Salvar'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={mode === 'leave'}
        onOpenChange={(o) => !o && setMode(null)}
        title="Abandonar ciclo?"
        description={`Você continua membro do ${cycle.clubName} e pode voltar a este ciclo enquanto ele estiver ativo.`}
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setMode(null)}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              setJoined(false);
              setMode(null);
              toast('Você saiu do ciclo (exemplo)');
            }}
          >
            Abandonar
          </Button>
        </div>
      </Modal>
    </div>
  );
}
