import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { type ReactNode } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Compass,
  Home,
  KeyRound,
  Scale,
  Sparkles,
  UserRound,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { BrandLogo } from '@/components/ui/brand-logo';
import { ThemeToggle } from '@/components/ui/theme-toggle';

type StaticPath =
  | '/'
  | '/design-system'
  | '/login'
  | '/forgot-password'
  | '/reset-password'
  | '/register'
  | '/onboarding'
  | '/home'
  | '/search'
  | '/discover'
  | '/friends'
  | '/messages'
  | '/notifications'
  | '/clubs'
  | '/clubs/new'
  | '/settings'
  | '/settings/delete-account'
  | '/settings/profile'
  | '/privacy'
  | '/terms';

interface RouteRow {
  to: StaticPath;
  label: string;
  path: string;
  desc: string;
  status: string | null;
}

interface Group {
  title: string;
  icon: ReactNode;
  rows: RouteRow[];
  extra?: ReactNode;
}

export const Route = createFileRoute('/rotas')({
  head: () => ({
    meta: [
      { title: 'Todas as rotas · CommonRoom' },
      {
        name: 'description',
        content:
          'Índice com todas as telas do CommonRoom já no ar: design system, contas, produto, clubes e páginas legais.',
      },
      { property: 'og:title', content: 'Todas as rotas · CommonRoom' },
      {
        property: 'og:description',
        content: 'Um atalho para ver cada tela do projeto publicado.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: RoutesIndexPage,
});

const ROW_CLASS =
  'flex flex-col rounded-xl border border-border bg-card px-4 py-3 text-left transition-colors hover:border-primary/60 hover:bg-primary/10 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring';

const GROUPS: Group[] = [
  {
    title: 'Identidade',
    icon: <Sparkles size={16} />,
    rows: [
      {
        to: '/design-system',
        label: 'Design System',
        path: '/design-system',
        desc: 'Cores, tipografia, marca e a biblioteca completa de componentes.',
        status: 'Vitrine',
      },
      {
        to: '/',
        label: 'Landing pública (ACS-01)',
        path: '/ (raiz)',
        desc: 'Apresentação pública com como funciona, proteção de spoilers e prévias dos clubes.',
        status: null,
      },
    ],
  },
  {
    title: 'Contas e acesso',
    icon: <KeyRound size={16} />,
    rows: [
      {
        to: '/login',
        label: 'Entrar',
        path: '/login',
        desc: 'Formulário de acesso com validação, recuperação por e-mail e bloqueio simulado.',
        status: 'Demonstração',
      },
      {
        to: '/forgot-password',
        label: 'Esqueci a senha (ACS-04)',
        path: '/forgot-password',
        desc: 'Solicitação de link com confirmação segura e abertura simulada do e-mail.',
        status: 'Demonstração',
      },
      {
        to: '/reset-password',
        label: 'Criar nova senha (ACS-05)',
        path: '/reset-password',
        desc: 'Nova senha e confirmação, com simulação de link expirado.',
        status: 'Demonstração',
      },
      {
        to: '/register',
        label: 'Criar conta',
        path: '/register',
        desc: 'Cadastro com validação de nome, e-mail e senha e aceite dos termos.',
        status: 'Demonstração',
      },
      {
        to: '/onboarding',
        label: 'Seus interesses',
        path: '/onboarding',
        desc: 'Escolha de tipos de mídia e gêneros que personaliza a home.',
        status: 'Demonstração',
      },
    ],
    extra: (
      <Link
        to="/reset-password/$token"
        params={{ token: 'demo-token' }}
        className={ROW_CLASS}
      >
        <RowContent
          label="Redefinir pelo link do e-mail"
          path="/reset-password/demo-token"
          desc="Exemplo de acesso com token de recuperação demonstrativo."
          status="Demonstração"
        />
      </Link>
    ),
  },
  {
    title: 'Produto',
    icon: <Compass size={16} />,
    rows: [
      {
        to: '/home',
        label: 'Home',
        path: '/home',
        desc: 'Primeiro acesso ou usuário ativo, com ciclo, clubes, amigos e recomendações.',
        status: 'Demonstração',
      },
      {
        to: '/search',
        label: 'Buscar',
        path: '/search',
        desc: 'Busca unificada com abas, filtros na URL, paginação e estados vazios.',
        status: 'Demonstração',
      },
      {
        to: '/discover',
        label: 'Discover',
        path: '/discover',
        desc: 'Atalho histórico da exploração, hoje resolvido pela busca.',
        status: 'Redireciona',
      },
    ],
    extra: (
      <Link to="/media/$id" params={{ id: 'duna' }} className={ROW_CLASS}>
        <RowContent
          label="Detalhe da mídia"
          path="/media/duna"
          desc="Capa, ações de salvar e avaliar, clubes que discutem a obra e reviews."
          status="Demonstração"
        />
      </Link>
    ),
  },
  {
    title: 'Comunidade',
    icon: <Users size={16} />,
    rows: [
      {
        to: '/clubs',
        label: 'Meus clubes (CLB-01)',
        path: '/clubs',
        desc: 'Seus clubes, papéis, solicitações e convites com aceite e recusa.',
        status: 'Demonstração',
      },
      {
        to: '/clubs/new',
        label: 'Criar clube (CLB-04)',
        path: '/clubs/new',
        desc: 'Formulário com obra opcional, idioma, privacidade e criação demonstrativa como Dono.',
        status: 'Demonstração',
      },
    ],
    extra: (
      <>
        <Link
          to="/clubs/new"
          search={{ mediaId: 'duna' }}
          className={ROW_CLASS}
        >
          <RowContent
            label="Criar clube com Duna"
            path="/clubs/new?mediaId=duna"
            desc="Obra de referência pré-selecionada para o próximo ciclo."
            status="Demonstração"
          />
        </Link>
        <Link
          to="/clubs/$id/cycles/new"
          params={{ id: 'leitores-de-duna' }}
          search={{ mediaId: 'duna' }}
          className={ROW_CLASS}
        >
          <RowContent
            label="Abrir primeiro ciclo"
            path="/clubs/leitores-de-duna/cycles/new?mediaId=duna"
            desc="Próximo passo identificado como provisório, com obra selecionada."
            status="Provisório"
          />
        </Link>
        <Link
          to="/clubs/$id"
          params={{ id: 'leitores-de-duna' }}
          search={{ view: 'moderator' }}
          className={ROW_CLASS}
        >
          <RowContent
            label="Leitores de Duna · Dono sem ciclo"
            path="/clubs/leitores-de-duna?view=moderator"
            desc="Novo estado CLB-03 com primeiro ciclo, convites e discussões vazias."
            status="Demonstração"
          />
        </Link>
        <Link
          to="/clubs/$id/settings"
          params={{ id: 'leitores-de-duna' }}
          className={ROW_CLASS}
        >
          <RowContent
            label="Configurações de Leitores de Duna"
            path="/clubs/leitores-de-duna/settings"
            desc="Destino demonstrativo do atalho de configurações do clube."
            status="Provisório"
          />
        </Link>
        <Link
          to="/clubs/$id"
          params={{ id: 'sci-fi-after-dark' }}
          search={{ view: 'visitor' }}
          className={ROW_CLASS}
        >
          <RowContent
            label="Clube público"
            path="/clubs/sci-fi-after-dark"
            desc="Visão de não membro e, pelo seletor Visão, de membro e moderador (CLB-03)."
            status="Demonstração"
          />
        </Link>
        <Link
          to="/clubs/$id"
          params={{ id: 'classicos-em-30-dias' }}
          className={ROW_CLASS}
        >
          <RowContent
            label="Clube privado"
            path="/clubs/classicos-em-30-dias"
            desc="Entrada por solicitação, com discussões visíveis apenas para membros."
            status="Demonstração"
          />
        </Link>
        <Link
          to="/clubs/$id"
          params={{ id: 'ghibli-por-convite' }}
          className={ROW_CLASS}
        >
          <RowContent
            label="Clube por convite"
            path="/clubs/ghibli-por-convite"
            desc="Acesso somente por convite, com estado para quem recebeu um."
            status="Demonstração"
          />
        </Link>
        <Link
          to="/clubs/$id/cycles/$cid"
          params={{ id: 'sci-fi-after-dark', cid: 'duna' }}
          className={ROW_CLASS}
        >
          <RowContent
            label="Ciclo de Duna"
            path="/clubs/sci-fi-after-dark/cycles/duna"
            desc="Progresso, checkpoints que liberam pelo capítulo, cronograma e saída do ciclo (CYC-01)."
            status="Demonstração"
          />
        </Link>
      </>
    ),
  },
  {
    title: 'Social',
    icon: <UserRound size={16} />,
    rows: [
      {
        to: '/notifications',
        label: 'Notificações (SOC-05)',
        path: '/notifications',
        desc: 'Novidades sem spoilers, filtros e leitura sincronizada com o sino global.',
        status: 'Demonstração',
      },
      {
        to: '/messages',
        label: 'Mensagens (SOC-04)',
        path: '/messages',
        desc: 'Lista de conversas, busca local e seleção de amigos; chat ao lado no computador.',
        status: 'Demonstração',
      },
      {
        to: '/settings',
        label: 'Configurações (SOC-06)',
        path: '/settings',
        desc: 'Perfil, conta, privacidade, notificações, páginas legais e saída da conta.',
        status: 'Demonstração',
      },
      {
        to: '/settings/delete-account',
        label: 'Excluir conta (SOC-06)',
        path: '/settings/delete-account',
        desc: 'Bloqueio por clube ativo, simulação de estado e confirmação por senha (Q19).',
        status: 'Demonstração',
      },
      {
        to: '/settings/profile',
        label: 'Editar perfil (SOC-02)',
        path: '/settings/profile',
        desc: 'Foto com prévia e validação, nome, bio, interesses e privacidade do progresso.',
        status: 'Demonstração',
      },
      {
        to: '/friends',
        label: 'Amigos (SOC-03)',
        path: '/friends',
        desc: 'Amigos, pedidos recebidos e enviados, com aceite, recusa e remoção de amizade.',
        status: 'Demonstração',
      },
    ],
    extra: (
      <>
        <Link to="/messages/$id" params={{ id: 'ana' }} className={ROW_CLASS}>
          <RowContent
            label="Conversa com Ana (SOC-04)"
            path="/messages/ana"
            desc="Envio demonstrativo, não lidas e estados de reconexão e amizade desfeita."
            status="Demonstração"
          />
        </Link>
        <Link
          to="/u/$username"
          params={{ username: 'me' }}
          className={ROW_CLASS}
        >
          <RowContent
            label="Meu perfil (SOC-01)"
            path="/u/me"
            desc="Resumo do perfil com progresso, concluídos e atalhos para amigos e edição."
            status="Demonstração"
          />
        </Link>
        <Link
          to="/u/$username"
          params={{ username: 'ana' }}
          className={ROW_CLASS}
        >
          <RowContent
            label="Perfil de Ana"
            path="/u/ana"
            desc="Perfil de outra pessoa, com mensagem e confirmação para desfazer amizade."
            status="Demonstração"
          />
        </Link>
      </>
    ),
  },
  {
    title: 'Legal',
    icon: <Scale size={16} />,
    rows: [
      {
        to: '/privacy',
        label: 'Política de Privacidade',
        path: '/privacy',
        desc: 'Como tratamos dados, analytics e cookies do projeto publicado.',
        status: null,
      },
      {
        to: '/terms',
        label: 'Termos de Uso',
        path: '/terms',
        desc: 'Regras de conta, clubes, spoilers, moderação e saída.',
        status: null,
      },
    ],
  },
];

function RowContent({
  label,
  path,
  desc,
  status,
}: {
  label: string;
  path: string;
  desc: string;
  status: string | null;
}) {
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="font-serif text-base font-medium tracking-tight">
          {label}
        </span>
        <code className="font-mono text-[11px] text-muted-foreground">
          {path}
        </code>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        {desc}
      </p>
      {status && (
        <Badge
          variant="outline"
          className="mt-2 w-fit bg-background text-[9px]"
        >
          {status}
        </Badge>
      )}
    </>
  );
}

function StaticRow({ to, label, path, desc, status }: RouteRow) {
  return (
    <Link to={to} className={ROW_CLASS}>
      <RowContent label={label} path={path} desc={desc} status={status} />
    </Link>
  );
}

function RoutesIndexPage() {
  const navigate = useNavigate();

  const goBack = () => {
    if (window.history.length > 1) window.history.back();
    else void navigate({ to: '/design-system' });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto grid h-16 max-w-4xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={goBack}
              className="flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft size={16} aria-hidden /> Voltar
            </button>
            <span className="truncate text-sm font-medium">Todas as rotas</span>
          </div>
          <div className="flex shrink-0 items-center gap-4">
            <BrandLogo
              variant="compact"
              className="hidden text-[11px] sm:inline-flex"
            />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl px-5 pb-16 pt-10 sm:pt-14">
        <p className="section-kicker">CommonRoom / Navegação</p>
        <h1 className="mt-3 font-serif text-[34px] font-medium leading-[1.15] tracking-[-1.2px] sm:text-[44px]">
          Todas as rotas do projeto<span className="text-primary">.</span>
        </h1>
        <p className="mt-4 max-w-[560px] text-sm leading-7 text-muted-foreground">
          Um atalho para cada tela que já existe no CommonRoom publicado. Toque
          em um card para abrir a página.
        </p>
        <p className="mt-4 flex max-w-[560px] items-start gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
          <BookOpen size={13} className="mt-0.5 shrink-0 text-primary" />
          <span>
            Telas marcadas como{' '}
            <span className="font-medium text-foreground">Demonstração</span>{' '}
            ainda não salvam dados.
          </span>
        </p>

        <div className="mt-10 space-y-10">
          {GROUPS.map((group, i) => (
            <section key={group.title} aria-labelledby={`grupo-${i}`}>
              <div className="mb-4 flex items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border text-accent">
                  {group.icon}
                </span>
                <div>
                  <p className="section-kicker mb-0.5">
                    {String(i + 1).padStart(2, '0')} / {group.title}
                  </p>
                  <h2
                    id={`grupo-${i}`}
                    className="font-serif text-xl font-medium tracking-tight"
                  >
                    {group.title}
                  </h2>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {group.rows.map((row) => (
                  <StaticRow key={row.path} {...row} />
                ))}
                {group.extra}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-12 flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
          <Home size={14} className="shrink-0 text-primary" />
          <p>
            A home é a tela mais completa: comece por ela se quiser ver o
            produto funcionando.
          </p>
        </div>
      </main>

      <footer className="border-t border-border py-6">
        <nav
          aria-label="Links do rodapé"
          className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-5 text-xs text-muted-foreground"
        >
          <Link
            to="/design-system"
            className="hover:text-foreground hover:underline"
          >
            Design System
          </Link>
          <Link to="/privacy" className="hover:text-foreground hover:underline">
            Política de Privacidade
          </Link>
          <Link to="/terms" className="hover:text-foreground hover:underline">
            Termos de Uso
          </Link>
          <span className="text-[10px]">CommonRoom · v0.1.0</span>
        </nav>
      </footer>
    </div>
  );
}
