import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  Film,
  SearchX,
  Sparkles,
  Tv,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { GENRES } from '@/lib/onboarding';
import {
  QUICK_SUGGESTIONS,
  TABS,
  resultsLabel,
  searchClubs,
  searchMedia,
  searchPeople,
  type Filters,
  type Tab,
} from '@/lib/search-data';
import { showSearchSuggestions } from '@/lib/search-query';
import { cn } from '@/lib/utils';

const FILTER_KEYS = [
  'tipo',
  'genero',
  'ano',
  'ordem',
  'privacidade',
  'atividade',
  'idioma',
  'afinidade',
  'status',
] as const;
type FilterKey = (typeof FILTER_KEYS)[number];
type SearchParams = {
  q?: string | undefined;
  type?: Tab | undefined;
  page?: number | undefined;
} & { [K in FilterKey]?: string | undefined };

export const Route = createFileRoute('/search')({
  validateSearch: (s: Record<string, unknown>): SearchParams => {
    const out: SearchParams = {};
    if (typeof s['q'] === 'string') out.q = s['q'];
    const t = s['type'];
    if (t === 'midias' || t === 'clubes' || t === 'pessoas') out.type = t;
    const p = Number(s['page']);
    if (Number.isInteger(p) && p > 1) out.page = p;
    for (const k of FILTER_KEYS)
      if (typeof s[k] === 'string' && s[k]) out[k] = s[k] as string;
    return out;
  },
  head: () => ({
    meta: [
      { title: 'Buscar · CommonRoom' },
      {
        name: 'description',
        content:
          'Busque livros, filmes, séries, animes, clubes e pessoas no CommonRoom.',
      },
      { property: 'og:title', content: 'Buscar · CommonRoom' },
      {
        property: 'og:description',
        content: 'Explore histórias, clubes e pessoas no CommonRoom.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: SearchPage,
});

const KIND_ICON = {
  Livros: BookOpen,
  Filmes: Film,
  Séries: Tv,
  Animes: Tv,
} as Record<string, typeof BookOpen>;
const KIND_SINGULAR: Record<string, string> = {
  Livros: 'Livro',
  Filmes: 'Filme',
  Séries: 'Série',
  Animes: 'Anime',
};

type Opt = { value: string; label: string };
const FILTERS: Record<
  Tab,
  { key: FilterKey; label: string; options: Opt[] }[]
> = {
  midias: [
    {
      key: 'tipo',
      label: 'Tipo',
      options: [
        { value: '', label: 'todos' },
        ...['Livros', 'Filmes', 'Séries', 'Animes'].map((v) => ({
          value: v,
          label: v,
        })),
      ],
    },
    {
      key: 'genero',
      label: 'Gênero',
      options: [
        { value: '', label: 'todos' },
        ...GENRES.map((g) => ({ value: g, label: g })),
      ],
    },
    {
      key: 'ano',
      label: 'Ano',
      options: [
        { value: '', label: 'todos' },
        { value: '2020+', label: '2020+' },
        { value: '2000-2019', label: '2000–2019' },
        { value: 'classicos', label: 'Clássicos antes de 2000' },
      ],
    },
    {
      key: 'ordem',
      label: 'Ordenar',
      options: [
        { value: '', label: 'relevância' },
        { value: 'recentes', label: 'mais recentes' },
        { value: 'avaliados', label: 'mais avaliados' },
      ],
    },
  ],
  clubes: [
    {
      key: 'idioma',
      label: 'Idioma',
      options: [
        { value: '', label: 'todos' },
        { value: 'Português', label: 'Português' },
        { value: 'Inglês', label: 'Inglês' },
      ],
    },
    {
      key: 'privacidade',
      label: 'Privacidade',
      options: [
        { value: '', label: 'todas' },
        ...['Público', 'Privado', 'Por convite'].map((v) => ({
          value: v,
          label: v,
        })),
      ],
    },
    {
      key: 'atividade',
      label: 'Atividade',
      options: [
        { value: '', label: 'todos' },
        { value: 'ativo', label: 'com ciclo ativo' },
      ],
    },
    {
      key: 'ordem',
      label: 'Ordenar',
      options: [
        { value: '', label: 'relevância' },
        { value: 'membros', label: 'mais membros' },
      ],
    },
  ],
  pessoas: [
    {
      key: 'afinidade',
      label: 'Gêneros em comum',
      options: [
        { value: '', label: 'todos' },
        ...[
          'Ficção científica',
          'Fantasia',
          'Mistério',
          'Clássicos',
          'Animes',
        ].map((v) => ({ value: v, label: v })),
      ],
    },
    {
      key: 'status',
      label: 'Status',
      options: [
        { value: '', label: 'todos' },
        { value: 'online', label: 'online agora' },
      ],
    },
  ],
};

const PAGES = 3;

function SearchPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const tab: Tab = search.type ?? 'midias';
  const q = search.q ?? '';
  const page = Math.min(PAGES, search.page ?? 1);
  const [loading, setLoading] = useState(false);
  const first = useRef(true);

  // Light skeleton whenever the query, tab, filters or page change (mock latency).
  const key = JSON.stringify(search);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 350);
    return () => clearTimeout(t);
  }, [key]);

  const filters: Filters = {
    q,
    tipo: '',
    genero: '',
    ano: '',
    ordem: '',
    privacidade: '',
    atividade: '',
    idioma: '',
    afinidade: '',
    status: '',
  };
  for (const k of FILTER_KEYS) filters[k] = search[k] ?? '';

  const set = (patch: SearchParams) =>
    navigate({
      to: '.',
      search: (prev) => ({ ...prev, page: undefined, ...patch }),
      replace: true,
    });
  const setTab = (t: Tab) => {
    const next: SearchParams = { type: t === 'midias' ? undefined : t };
    for (const k of FILTER_KEYS) next[k] = undefined;
    set(next);
  };
  const media = tab === 'midias' ? searchMedia(filters) : [];
  const clubs = tab === 'clubes' ? searchClubs(filters) : [];
  const people = tab === 'pessoas' ? searchPeople(filters) : [];
  const count = media.length + clubs.length + people.length;
  const idle = showSearchSuggestions(q);
  const suggestions = idle ? QUICK_SUGGESTIONS[tab] : undefined;

  return (
    <>
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-6 md:px-8 md:py-10">
        <h1 className="break-words font-serif text-3xl font-semibold">
          {q ? `Resultados para "${q}"` : 'Explorar'}
        </h1>

        <div
          role="tablist"
          aria-label="Categorias"
          className="grid grid-cols-3 border-b border-border"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                '-mb-px border-b-2 py-2.5 text-sm transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                tab === t.id
                  ? 'border-primary font-semibold text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS[tab].map((f) => {
            const value = search[f.key] ?? '';
            return (
              <FilterSelect
                key={f.key}
                label={f.label}
                value={value}
                options={f.options}
                onChange={(v) => set({ [f.key]: v })}
              />
            );
          })}
        </div>

        {suggestions && (
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles className="size-4 text-primary" /> Sugestões rápidas
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {suggestions.chips.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => set({ q: s })}
                  className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5 text-sm hover:bg-primary/20"
                >
                  {s}
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {suggestions.hint}
            </p>
          </div>
        )}

        {loading ? (
          <div
            aria-busy="true"
            aria-label="Carregando resultados"
            className="space-y-3"
          >
            <Skeleton className="h-4 w-24" />
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
        ) : count === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-12 text-center">
            <SearchX className="size-10 text-muted-foreground" />
            <p className="font-medium">
              Nenhum resultado encontrado para essa busca
            </p>
            <p className="text-sm text-muted-foreground">
              Tente outro termo ou remova alguns filtros.
            </p>
            <Button
              variant="outline"
              onClick={() => {
                set({
                  q: undefined,
                  ...Object.fromEntries(FILTER_KEYS.map((k) => [k, undefined])),
                });
              }}
            >
              Limpar filtros
            </Button>
          </div>
        ) : (
          <>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {resultsLabel(count)}
            </p>
            <ul className="space-y-3">
              {media.map((m) => {
                const Icon = KIND_ICON[m.kind] ?? BookOpen;
                return (
                  <li key={m.id}>
                    <a
                      href={`/media/${m.id}`}
                      className="group flex items-center gap-4 rounded-xl border border-border bg-card p-3 transition-colors hover:border-primary"
                    >
                      <Cover src={m.cover} title={m.title} icon={Icon} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-serif text-lg font-semibold">
                          {m.title}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {[m.by, KIND_SINGULAR[m.kind], m.year]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                      <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </a>
                  </li>
                );
              })}
              {clubs.map((c) => (
                <li key={c.id}>
                  <a
                    href={`/clubs/${c.id}`}
                    className="group flex items-center gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary"
                  >
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                      <Users className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="truncate font-semibold">{c.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {[c.privacy, `${c.members} membros`, c.now]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                  </a>
                </li>
              ))}
              {people.map((p) => (
                <li key={p.id}>
                  <a
                    href={`/u/${p.id}`}
                    className="group flex items-center gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary"
                  >
                    <Person name={p.name} src={p.avatar} online={p.online} />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="font-semibold">
                        {p.name}{' '}
                        <span className="font-normal text-muted-foreground">
                          {p.handle}
                          {p.online ? ' · Online' : ''}
                        </span>
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {p.genres.map((g) => (
                          <Badge key={g} variant="outline">
                            {g}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                  </a>
                </li>
              ))}
            </ul>
            <nav
              aria-label="Paginação"
              className="flex items-center justify-center gap-2 pt-2"
            >
              {Array.from({ length: PAGES }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-current={n === page ? 'page' : undefined}
                  onClick={() =>
                    navigate({
                      to: '.',
                      search: (prev) => ({
                        ...prev,
                        page: n === 1 ? undefined : n,
                      }),
                    })
                  }
                  className={cn(
                    'size-9 rounded-full border text-sm transition-colors',
                    n === page
                      ? 'border-foreground bg-foreground text-background dark:border-primary dark:bg-primary dark:text-primary-foreground'
                      : 'border-border hover:border-primary',
                  )}
                >
                  {n}
                </button>
              ))}
              <button
                type="button"
                disabled={page >= PAGES}
                onClick={() =>
                  navigate({
                    to: '.',
                    search: (prev) => ({ ...prev, page: page + 1 }),
                  })
                }
                className="inline-flex h-9 items-center gap-1 rounded-full border border-border px-3 text-sm hover:border-primary disabled:opacity-50"
              >
                Próxima <ChevronRight className="size-4" />
              </button>
            </nav>
            {page > 1 && (
              <p className="text-center text-xs text-muted-foreground">
                Exemplo: as páginas 2 e 3 repetem os mesmos resultados de
                demonstração.
              </p>
            )}
          </>
        )}
      </div>
    </>
  );
}

function Cover({
  src,
  title,
  icon: Icon,
}: {
  src: string;
  title: string;
  icon: typeof BookOpen;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
      {failed ? (
        <div className="flex h-full items-center justify-center text-muted-foreground">
          <Icon className="size-5" />
        </div>
      ) : (
        <img
          src={src}
          alt={`Capa de ${title}`}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}

function Person({
  name,
  src,
  online,
}: {
  name: string;
  src: string;
  online: boolean;
}) {
  const [failed, setFailed] = useState(!src);
  return (
    <span className="relative shrink-0">
      {failed ? (
        <span className="flex size-12 items-center justify-center rounded-full border border-border bg-muted font-semibold">
          {name[0]}
        </span>
      ) : (
        <img
          src={src}
          alt={name}
          onError={() => setFailed(true)}
          className="size-12 rounded-full border border-border object-cover"
        />
      )}
      {online && (
        <span
          aria-label="Online"
          className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full border-2 border-card bg-primary"
        />
      )}
    </span>
  );
}

// Radix forbids an empty item value, so "todos" is carried by this sentinel and
// mapped back to "no filter" before it reaches the URL.
const ALL = '__all__';

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Opt[];
  onChange: (v: string | undefined) => void;
}) {
  const active = !!value;
  return (
    <Select
      value={value || ALL}
      onValueChange={(v) => onChange(v === ALL ? undefined : v)}
    >
      <SelectTrigger
        aria-label={`Filtro ${label}`}
        className={cn(
          'h-auto w-auto gap-1.5 rounded-full border px-3 py-1.5 text-sm shadow-none transition-colors',
          'data-[state=open]:ring-2 data-[state=open]:ring-ring',
          '[&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:opacity-100 [&>svg]:transition-transform data-[state=open]:[&>svg]:rotate-180',
          active
            ? 'border-primary bg-primary/15 text-foreground'
            : 'border-border bg-card text-foreground hover:border-primary',
        )}
      >
        <span className="text-muted-foreground">{label}:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="min-w-[11rem] rounded-xl border-border bg-popover text-popover-foreground shadow-lg">
        {options.map((o) => (
          <SelectItem
            key={o.value || ALL}
            value={o.value || ALL}
            className="rounded-md py-1.5 pl-3 pr-8 focus:bg-primary/15 focus:text-foreground"
          >
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
