import { createFileRoute, Link, useHydrated } from '@tanstack/react-router';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Sun,
  Moon,
  ArrowUpRight,
  ArrowRight,
  Plus,
  Search,
  BookOpen,
  Film,
  Tv,
  Sparkles,
  Check,
  LockKeyhole,
  Palette,
  Layers,
  Type,
  ShieldCheck,
  Bell,
  Heart,
  Calendar,
  Send,
  LogOut,
  MessageSquarePlus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { ProgressBar } from '@/components/ui/progress-bar';
import { MediaCard } from '@/components/ui/media-card';
import { BrandLogo } from '@/components/ui/brand-logo';
import { ClubCard } from '@/components/ui/club-card';
import { SpoilerCard } from '@/components/ui/spoiler-card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Modal } from '@/components/ui/modal';
import { Toast } from '@/components/ui/toast';
export const Route = createFileRoute('/design-system')({
  head: () => ({
    meta: [
      { title: 'Design System · CommonRoom' },
      {
        name: 'description',
        content:
          'A identidade visual e a biblioteca de componentes do CommonRoom. Histórias compartilhadas, experiências consistentes.',
      },
      { property: 'og:title', content: 'Design System · CommonRoom' },
      {
        property: 'og:description',
        content: 'Uma base em comum para compartilhar boas histórias.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: DesignSystem,
});
function SectionTitle({
  number,
  title,
  description,
  icon,
}: {
  number: string;
  title: string;
  description: string;
  icon: ReactNode;
}) {
  return (
    <div className="mb-6 flex items-start gap-3">
      <span className="mt-1 flex size-9 shrink-0 items-center justify-center rounded-lg border border-border text-accent">
        {icon}
      </span>
      <div>
        <p className="section-kicker mb-1">{number} / Fundamentos</p>
        <h2 className="font-serif text-2xl font-medium tracking-tight">
          {title}
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  );
}
function Specimen({
  number,
  title,
  description,
  children,
  className = '',
}: {
  number: string;
  title: string;
  description: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <article className={`specimen flex min-w-0 flex-col ${className}`}>
      <div className="flex items-start justify-between border-b border-border px-6 py-5">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            {description}
          </p>
        </div>
        <span className="font-mono text-[10px] text-muted-foreground/60">
          {number}
        </span>
      </div>
      <div className="flex-1 p-6">{children}</div>
    </article>
  );
}
const portraits = {
  ana: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=128&h=128&q=80',
  joao: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=128&h=128&q=80',
  mariana:
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=128&h=128&q=80',
};

const clubBanners = {
  duna: 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=900&q=80',
  bladeRunner:
    'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=900&q=80',
  books:
    'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=900&q=80',
};

const mediaCovers = {
  duna: 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=600&h=900&q=80',
  arrival:
    'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=600&h=900&q=80',
  frieren:
    'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&h=900&q=80',
};

function DesignSystem() {
  const [dark, setDark] = useState(false);
  const hydrated = useHydrated();
  const [modal, setModal] = useState<'confirm' | 'read' | 'post' | null>(null);
  const [notice, setNotice] = useState<{
    title: string;
    description: string;
    variant: 'success' | 'warning';
  } | null>(null);
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postBoundary, setPostBoundary] = useState('Sem spoiler até Cap. 12');
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    return () => {
      document.documentElement.classList.remove('dark');
    };
  }, [dark]);
  const notify = (text: string) =>
    setNotice({
      title: text,
      description:
        'Exemplo interativo do design system. Nenhum dado foi salvo.',
      variant: 'success',
    });
  const notifyExit = () =>
    setNotice({
      title: 'Você saiu do clube Leitores de Sci-Fi.',
      description:
        'Seus posts anteriores permanecem no histórico. Exemplo interativo, sem alterações reais.',
      variant: 'warning',
    });
  const colors = [
    {
      name: dark ? 'Midnight' : 'Paper',
      code: dark ? '#12151C' : '#F8F1E7',
      token: 'background',
      usage: 'Fundo',
    },
    {
      name: dark ? 'Dark Card' : 'White',
      code: dark ? '#1B202B' : '#FFFFFF',
      token: 'card',
      usage: 'Superfícies',
    },
    {
      name: dark ? 'Paper' : 'Midnight',
      code: dark ? '#F8F1E7' : '#0B1020',
      token: 'foreground',
      usage: 'Texto principal',
    },
    {
      name: 'Gold',
      code: '#D4A373',
      token: 'primary',
      usage: 'Destaque primário',
    },
    {
      name: 'Deep Blue',
      code: '#2E4A6B',
      token: 'secondary',
      usage: 'Destaque secundário',
    },
    {
      name: 'Warm Brown',
      code: '#8B5E3C',
      token: 'accent',
      usage: 'Apoio e destaque',
    },
    {
      name: dark ? 'Dark Border' : 'Sand',
      code: dark ? '#2A3140' : '#E6DDD0',
      token: 'border',
      usage: 'Bordas',
    },
  ];
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 px-6 py-6">
          <a
            href="#top"
            aria-label="CommonRoom — início"
            className="rounded-sm focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BrandLogo
              variant="horizontal"
              className="text-[10px] sm:text-[13px]"
            />
          </a>
          <div className="flex items-center gap-5">
            <Link
              to="/rotas"
              className="hidden rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring sm:block"
            >
              Todas as rotas
            </Link>
            <span className="hidden text-xs text-muted-foreground sm:block">
              Um lugar para boas histórias.
            </span>
            <div className="flex rounded-full border border-border bg-card p-1">
              <button
                aria-label="Ativar modo claro"
                aria-pressed={!dark}
                onClick={() => setDark(false)}
                className={`flex size-8 items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring ${!dark ? 'bg-primary/20 text-accent' : 'text-muted-foreground'}`}
              >
                <Sun size={16} />
              </button>
              <button
                aria-label="Ativar modo escuro"
                aria-pressed={dark}
                onClick={() => setDark(true)}
                className={`flex size-8 items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-ring ${dark ? 'bg-primary/20 text-primary' : 'text-muted-foreground'}`}
              >
                <Moon size={15} />
              </button>
            </div>
          </div>
        </div>
      </header>
      <main id="top" className="mx-auto max-w-[1120px] px-6 pb-16">
        <section className="pb-10 pt-14">
          <div className="mb-5 flex items-center gap-2">
            <span className="section-kicker">CommonRoom / Design System</span>
            <Badge variant="outline" className="bg-card text-[9px]">
              v0.1.0
            </Badge>
          </div>
          <div className="flex items-end justify-between gap-8">
            <div>
              <h1 className="font-serif text-[36px] font-medium leading-[1.18] tracking-[-1.5px] sm:text-[47px]">
                Boas histórias começam
                <br />
                com uma base em comum<span className="text-primary">.</span>
              </h1>
              <p className="mt-5 max-w-[550px] text-sm leading-7 text-muted-foreground">
                Cores, tipografia e componentes que dão vida ao CommonRoom.
                <br className="hidden sm:block" /> Uma linguagem acolhedora para
                experiências compartilhadas.
              </p>
            </div>
            <div className="hidden items-center gap-2 rounded-full border border-border px-3 py-2 text-[10px] text-muted-foreground md:flex">
              <span className="size-1.5 rounded-full bg-primary" /> Em
              construção, juntos
            </div>
          </div>
        </section>
        <nav
          aria-label="Seções do design system"
          className="mb-12 flex flex-wrap gap-2 border-b border-border pb-5"
        >
          {[
            { id: 'marca', label: 'Marca', icon: <Sparkles size={14} /> },
            {
              id: 'cores',
              label: 'Paleta de cores',
              icon: <Palette size={14} />,
            },
            { id: 'tipografia', label: 'Tipografia', icon: <Type size={14} /> },
            {
              id: 'componentes',
              label: 'Componentes',
              icon: <Layers size={14} />,
            },
            {
              id: 'spoilers',
              label: 'Proteção de spoilers',
              icon: <ShieldCheck size={14} />,
            },
          ].map((item, i) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring ${i === 0 ? 'bg-primary/15 text-accent' : 'text-muted-foreground hover:bg-primary/10'}`}
            >
              {item.icon}
              {item.label}
            </a>
          ))}
        </nav>
        <section id="marca" aria-label="BrandLogo" className="mb-12">
          <SectionTitle
            number="00"
            title="Uma porta para todas as histórias"
            description="Portal, descoberta e conhecimento. Uma assinatura vetorial que acompanha cada superfície."
            icon={<Sparkles size={17} />}
          />
          <div className="grid gap-4 lg:grid-cols-2">
            {(['light', 'dark'] as const).map((surface) => (
              <div
                key={surface}
                role="group"
                aria-label={
                  surface === 'light'
                    ? 'Logo — Light surface'
                    : 'Logo — Dark surface'
                }
                className={`rounded-xl border border-border p-6 sm:p-8 ${surface === 'light' ? 'brand-surface-light bg-brand-paper' : 'brand-surface-dark bg-brand-midnight'}`}
              >
                <p className="mb-8 text-[10px] font-semibold uppercase tracking-[0.2em] opacity-65">
                  {surface === 'light'
                    ? 'Light surface / Paper'
                    : 'Dark surface / Midnight'}
                </p>
                <div className="flex min-h-64 items-center justify-center border-b border-current/15 pb-8">
                  <BrandLogo
                    variant="full"
                    showTagline
                    className="text-[14px] sm:text-base"
                  />
                </div>
                <div className="space-y-8 pt-8">
                  <div>
                    <p className="mb-4 text-[10px] uppercase tracking-widest opacity-65">
                      Horizontal / com tagline
                    </p>
                    <BrandLogo
                      variant="horizontal"
                      showTagline
                      className="text-[11px] sm:text-[14px]"
                    />
                  </div>
                  <div>
                    <p className="mb-4 text-[10px] uppercase tracking-widest opacity-65">
                      Compact / sem tagline
                    </p>
                    <BrandLogo variant="compact" />
                  </div>
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="mb-4 text-[10px] uppercase tracking-widest opacity-65">
                        Icon / 48 px
                      </p>
                      <BrandLogo variant="icon" className="text-[8.727px]" />
                    </div>
                    <div>
                      <p className="mb-4 text-[10px] uppercase tracking-widest opacity-65">
                        Monocromático
                      </p>
                      <BrandLogo
                        variant="compact"
                        monochrome
                        className="text-[11px]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
            BrandLogo: variant="full | horizontal | compact | icon" ·
            showTagline · monochrome · className. Compact e icon nunca exibem
            tagline. O SVG permanece nítido em qualquer escala.
          </p>
        </section>
        <section id="cores" className="mb-12">
          <div className="flex items-start justify-between gap-4">
            <SectionTitle
              number="01"
              title="Uma paleta com história"
              description="O calor do papel, a profundidade da noite e o brilho de uma boa descoberta."
              icon={<Palette size={17} />}
            />
            <Badge variant="outline" className="mt-4 hidden bg-card sm:flex">
              {dark ? <Moon size={11} /> : <Sun size={11} />}{' '}
              {dark ? 'Dark Mode' : 'Light Mode'}
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {colors.map((c) => (
              <div
                key={c.token}
                className="overflow-hidden rounded-xl border border-border bg-card"
              >
                <div
                  className="h-[83px] border-b border-border"
                  style={{ backgroundColor: `var(--${c.token})` }}
                />
                <div className="p-3.5">
                  <p className="text-xs font-semibold">{c.name}</p>
                  <p className="mt-1.5 font-mono text-[10px] text-muted-foreground">
                    {c.code}
                  </p>
                  <p className="mt-3 text-[9px] text-muted-foreground">
                    {c.usage}
                  </p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 flex items-center gap-1.5 text-[10px] text-muted-foreground">
            <Sun size={12} /> Identidade constante. Superfícies que se adaptam
            ao seu momento.
          </p>
        </section>
        <section id="tipografia" className="mb-12">
          <SectionTitle
            number="02"
            title="Entre páginas e pixels"
            description="Lora dá personalidade literária aos títulos. Inter mantém a interface clara e acolhedora."
            icon={<Type size={17} />}
          />
          <div className="specimen grid divide-y divide-border lg:grid-cols-[.72fr_1.28fr] lg:divide-x lg:divide-y-0">
            <div className="p-7">
              <p className="section-kicker">Famílias tipográficas</p>
              <p className="my-6 font-serif text-[58px] leading-none tracking-tight">
                Aa Bb Cc<span className="text-primary">.</span>
              </p>
              <p className="font-serif text-xl">Lora</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Display e títulos principais · Regular 400, Medium 500 e
                Semibold 600
              </p>
              <div className="my-6 border-t border-border" />
              <p className="text-xl font-semibold">Inter</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                Interface, subtítulos, corpo e metadados · Regular 400, Medium
                500 e Semibold 600
              </p>
            </div>
            <div className="divide-y divide-border px-7">
              <div className="py-5">
                <p className="font-serif text-[40px] font-medium leading-tight">
                  Boas histórias
                </p>
                <p className="mt-2 font-mono text-[10px] text-muted-foreground">
                  Display · Lora · 40 px / 2.5 rem · Medium 500
                </p>
              </div>
              <div className="py-5">
                <p className="font-serif text-[32px] font-medium leading-tight">
                  O início de uma boa história
                </p>
                <p className="mt-2 font-mono text-[10px] text-muted-foreground">
                  Título Principal (H1) · Lora · 32 px / 2 rem · Medium 500
                </p>
              </div>
              <div className="grid gap-5 py-5 sm:grid-cols-2">
                <div>
                  <p className="font-serif text-2xl font-medium">
                    Um novo capítulo
                  </p>
                  <p className="mt-2 font-mono text-[10px] text-muted-foreground">
                    Subtítulo (H2) · Lora · 24 px / 1.5 rem · Medium 500
                  </p>
                </div>
                <div>
                  <p className="text-base font-semibold">
                    Para ler e compartilhar
                  </p>
                  <p className="mt-2 font-mono text-[10px] text-muted-foreground">
                    Subtítulo (H3) · Inter · 16 px / 1 rem · Semibold 600
                  </p>
                </div>
              </div>
              <div className="py-5">
                <p className="text-sm font-normal leading-6">
                  Cada pessoa tem seu ritmo. Cada história merece ser vivida.
                </p>
                <p className="mt-2 font-mono text-[10px] text-muted-foreground">
                  Corpo de Texto (Body) · Inter · 14 px / 0.875 rem · Regular
                  400
                </p>
              </div>
              <div className="py-5">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Pequenos detalhes também contam histórias.
                </p>
                <p className="mt-2 font-mono text-[10px] text-muted-foreground">
                  Legenda / Metadados (Caption) · Inter · 11 px / 0.6875 rem ·
                  Medium 500
                </p>
              </div>
            </div>
          </div>
        </section>
        <section id="componentes">
          <SectionTitle
            number="03"
            title="Pequenas peças, muitas histórias"
            description="Uma biblioteca pensada para ser consistente, acessível e reutilizável. Explore os estados e interações."
            icon={<Layers size={17} />}
          />
          <div className="grid gap-5 md:grid-cols-2">
            <Specimen
              number="01"
              title="Button"
              description="Ações claras. Um convite para o próximo passo."
            >
              <p className="section-kicker mb-4">Botões sem ícone</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  onClick={() => notify('Ação primária selecionada')}
                >
                  Primário
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => notify('Ação secundária selecionada')}
                >
                  Secundário
                </Button>
                <Button
                  variant="outline"
                  onClick={() => notify('Ação de contorno selecionada')}
                >
                  Outline
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => notify('Ação discreta selecionada')}
                >
                  Ghost
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => setModal('confirm')}
                >
                  Excluir clube
                </Button>
              </div>
              <p className="section-kicker mb-4 mt-7">
                Botões com ícone à esquerda
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => notify('Novo clube iniciado — demonstração')}
                >
                  <Plus /> Criar clube
                </Button>
                <Button
                  variant="outline"
                  onClick={() => notify('Obra salva — demonstração')}
                >
                  <Heart /> Salvar obra
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => notify('Próxima etapa demonstrada')}
                >
                  <ArrowRight /> Continuar
                </Button>
              </div>
              <p className="section-kicker mb-4 mt-7">Estados especiais</p>
              <div className="flex flex-wrap items-center gap-3">
                <Button loading>Enviando...</Button>
                <Button disabled>Desabilitado</Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => notify('Botão pequeno selecionado')}
                >
                  Pequeno
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="Curtir exemplo"
                  onClick={() => notify('Você curtiu este exemplo')}
                >
                  <Heart />
                </Button>
              </div>
            </Specimen>
            <Specimen
              number="02"
              title="Input & Textarea"
              description="Espaço para encontrar e compartilhar ideias."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Busca"
                  placeholder="Encontre sua próxima história"
                  icon={<Search />}
                />
                <Input
                  label="Nome do clube"
                  defaultValue=""
                  placeholder="Ex.: Leitores da meia-noite"
                  error="O nome do clube é obrigatório."
                />
                <div className="sm:col-span-2">
                  <Textarea
                    label="Sua mensagem"
                    placeholder="Toda boa conversa começa com uma ideia…"
                  />
                </div>
              </div>
            </Specimen>
            <Specimen
              number="03"
              title="Badge"
              description="Um pouco de contexto, sem precisar dizer muito."
            >
              <p className="section-kicker mb-3">Tipos de mídia</p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="book">
                  <BookOpen size={12} />
                  Livro
                </Badge>
                <Badge variant="film">
                  <Film size={12} />
                  Filme
                </Badge>
                <Badge variant="series">
                  <Tv size={12} />
                  Série
                </Badge>
                <Badge variant="anime">
                  <Sparkles size={12} />
                  Anime
                </Badge>
              </div>
              <p className="section-kicker mb-3 mt-6">Status do ciclo</p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="active">
                  <span className="size-1.5 rounded-full bg-success" />
                  Ativo
                </Badge>
                <Badge variant="scheduled">
                  <Calendar size={11} />
                  Agendado
                </Badge>
                <Badge variant="completed">
                  <Check size={11} />
                  Concluído
                </Badge>
              </div>
              <p className="section-kicker mb-3 mt-6">
                Checkpoints e privacidade
              </p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">
                  <BookOpen size={11} />
                  Cap. 12
                </Badge>
                <Badge variant="outline">
                  <Tv size={11} />
                  S02E05
                </Badge>
                <Badge variant="outline">
                  <LockKeyhole size={11} />
                  Privado
                </Badge>
              </div>
            </Specimen>
            <Specimen
              number="04"
              title="Avatar"
              description="Pessoas no centro de cada experiência."
            >
              <p className="section-kicker mb-5">
                Retratos / recorte circular e borda
              </p>
              <div className="flex items-end gap-5">
                <div className="flex flex-col items-center gap-2">
                  <Avatar
                    name="Ana Martins"
                    src={portraits.ana}
                    size="sm"
                    className="border border-border"
                  />
                  <span className="font-mono text-[9px] text-muted-foreground">
                    sm · 32 px
                  </span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <Avatar
                    name="João Silva"
                    src={portraits.joao}
                    className="border border-border"
                  />
                  <span className="font-mono text-[9px] text-muted-foreground">
                    md · 40 px
                  </span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <Avatar
                    name="Mariana Costa"
                    src={portraits.mariana}
                    size="lg"
                    className="border-2 border-primary"
                  />
                  <span className="font-mono text-[9px] text-muted-foreground">
                    lg · 56 px
                  </span>
                </div>
              </div>
              <p className="section-kicker mb-4 mt-6">Fallback e presença</p>
              <div className="flex items-center gap-5">
                <Avatar
                  name="Clara Rocha"
                  src="data:image/png;base64,invalid"
                />
                <Avatar name="Mariana Costa" size="lg" online />
              </div>
              <div className="mt-4 flex flex-wrap gap-4 text-[10px] text-muted-foreground">
                <span>Iniciais automáticas</span>
                <span className="flex items-center gap-1.5">
                  <span className="size-1.5 rounded-full bg-primary" />
                  Online
                </span>
              </div>
              <p className="section-kicker mb-4 mt-6">
                Uma história, várias pessoas
              </p>
              <div className="flex items-center">
                <div className="flex -space-x-2">
                  {[
                    'Ana Martins',
                    'João Silva',
                    'Mariana Costa',
                    'Clara Rocha',
                  ].map((n) => (
                    <Avatar
                      key={n}
                      name={n}
                      size="sm"
                      className="border-2 border-card"
                    />
                  ))}
                </div>
                <span className="ml-3 text-xs text-muted-foreground">
                  +8 leitores juntos
                </span>
              </div>
            </Specimen>
            <Specimen
              number="05"
              title="ProgressBar"
              description="Cada pessoa tem seu ritmo. O progresso é compartilhado."
            >
              <div className="space-y-7">
                <ProgressBar value={67} label="Leitura compartilhada" />
                <ProgressBar
                  value={40}
                  label="O Hobbit"
                  checkpoint="Cap. 8 de 20"
                />
                <ProgressBar value={100} label="Ciclo concluído" />
                <ProgressBar
                  value={0}
                  label="Próxima história"
                  checkpoint="Ainda não iniciado"
                />
              </div>
            </Specimen>
            <Specimen
              number="06"
              title="MediaCard"
              description="Um primeiro encontro com a próxima história."
            >
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <MediaCard
                  title="Duna"
                  creator="Frank Herbert"
                  type="Livro"
                  rating={4.8}
                  cover={mediaCovers.duna}
                  onAction={() =>
                    notify('Duna foi adicionada aos salvos — demonstração')
                  }
                />
                <MediaCard
                  title="A Chegada"
                  creator="Denis Villeneuve"
                  type="Filme"
                  rating={4.6}
                  cover={mediaCovers.arrival}
                  onAction={() =>
                    notify('A Chegada foi adicionada aos salvos — demonstração')
                  }
                />
                <MediaCard
                  title="Frieren"
                  creator="Kanehito Yamada"
                  type="Anime"
                  rating={4.9}
                  cover={mediaCovers.frieren}
                  onAction={() =>
                    notify('Frieren foi adicionada aos salvos — demonstração')
                  }
                />
                <MediaCard
                  title="Arcane"
                  creator="Studio Fortiche"
                  type="Série"
                  rating={4.7}
                  onAction={() =>
                    notify('Arcane foi adicionada aos salvos — demonstração')
                  }
                />
              </div>
            </Specimen>
            <Specimen
              number="07"
              title="ClubCard"
              description="Encontrar sua comunidade é encontrar seu lugar."
              className="md:col-span-2"
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <ClubCard
                  name="Leitores de Sci-Fi"
                  description="Grandes universos, perguntas complexas e conversas sem pressa."
                  privacy="Público"
                  members={128}
                  currentType="Livro"
                  currentWork="Duna"
                  creatorName="anamartins"
                  creatorAvatar={portraits.ana}
                  banner={clubBanners.duna}
                  onAction={() =>
                    notify('Entrada no clube Leitores de Sci-Fi demonstrada')
                  }
                />
                <ClubCard
                  name="Cinema em Boa Companhia"
                  description="Um clube reservado para debater cinema, linguagem e memória."
                  privacy="Privado"
                  members={64}
                  currentType="Filme"
                  currentWork="Blade Runner 2049"
                  creatorName="joaosilva"
                  creatorAvatar={portraits.joao}
                  banner={clubBanners.bladeRunner}
                  onAction={() => notify('Solicitação de entrada demonstrada')}
                />
                <ClubCard
                  name="Entre Páginas & Café"
                  description="Um círculo íntimo de leituras compartilhadas e novos afetos."
                  privacy="Por Convite"
                  members={32}
                  currentType="Livro"
                  currentWork="O Hobbit"
                  creatorName="marianacosta"
                  creatorAvatar={portraits.mariana}
                  banner={clubBanners.books}
                  onAction={() => notify('Convite aceito nesta demonstração')}
                />
              </div>
            </Specimen>
            <div id="spoilers" className="md:col-span-2">
              <Specimen
                number="08"
                title="SpoilerCard"
                description="A surpresa faz parte da história. E nós cuidamos dela."
              >
                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <p className="section-kicker mb-3 flex items-center gap-1.5">
                      <LockKeyhole size={11} /> Antes do checkpoint
                    </p>
                    <SpoilerCard locked checkpoint="Capítulo 12" comments={4} />
                  </div>
                  <div>
                    <p className="section-kicker mb-3 flex items-center gap-1.5">
                      <ShieldCheck size={11} /> Checkpoint alcançado
                    </p>
                    <SpoilerCard
                      locked={false}
                      checkpoint="Cap. 12"
                      comments={4}
                      title="As escolhas que mudam o caminho"
                      author="Mariana Costa"
                      onRead={() => setModal('read')}
                    />
                  </div>
                </div>
                <p className="mt-4 flex items-center gap-2 text-[10px] text-muted-foreground">
                  <ShieldCheck size={13} /> No estado bloqueado, nenhum título
                  ou conteúdo da discussão é exibido.
                </p>
              </Specimen>
            </div>
            <Specimen
              number="09"
              title="Tabs"
              description="A aba ativa combina superfície preenchida e borda dourada."
              className="md:col-span-2"
            >
              <div className="grid gap-7 lg:grid-cols-2">
                <div>
                  <p className="section-kicker mb-3">Perfil / Estante</p>
                  <Tabs defaultValue="saved">
                    <TabsList className="grid h-auto w-full grid-cols-3 gap-1 bg-muted p-1">
                      <TabsTrigger value="saved" className="px-2 text-xs">
                        Salvos
                      </TabsTrigger>
                      <TabsTrigger value="progress" className="px-2 text-xs">
                        Em andamento
                      </TabsTrigger>
                      <TabsTrigger value="done" className="px-2 text-xs">
                        Concluídos
                      </TabsTrigger>
                    </TabsList>
                    <TabsContent
                      value="saved"
                      className="mt-4 rounded-lg border border-dashed border-border p-6 text-center"
                    >
                      <Heart className="mx-auto mb-3 text-primary" size={22} />
                      <p className="font-serif text-lg">
                        Sua próxima história está salva aqui.
                      </p>
                    </TabsContent>
                    <TabsContent
                      value="progress"
                      className="mt-4 rounded-lg border border-dashed border-border p-6 text-center"
                    >
                      <BookOpen
                        className="mx-auto mb-3 text-primary"
                        size={22}
                      />
                      <p className="font-serif text-lg">
                        O próximo capítulo espera por você.
                      </p>
                    </TabsContent>
                    <TabsContent
                      value="done"
                      className="mt-4 rounded-lg border border-dashed border-border p-6 text-center"
                    >
                      <Check className="mx-auto mb-3 text-primary" size={22} />
                      <p className="font-serif text-lg">
                        Cada final vira uma boa lembrança.
                      </p>
                    </TabsContent>
                  </Tabs>
                </div>
                <div>
                  <p className="section-kicker mb-3">Navegação do Clube</p>
                  <Tabs defaultValue="discussions">
                    <TabsList className="grid h-auto w-full grid-cols-3 gap-1 bg-muted p-1">
                      <TabsTrigger value="discussions" className="px-2 text-xs">
                        Discussões
                      </TabsTrigger>
                      <TabsTrigger value="members" className="px-2 text-xs">
                        Membros
                      </TabsTrigger>
                      <TabsTrigger value="polls" className="px-2 text-xs">
                        Enquetes
                      </TabsTrigger>
                    </TabsList>
                    <TabsContent
                      value="discussions"
                      className="mt-4 rounded-lg border border-dashed border-border p-6 text-center"
                    >
                      <MessageSquarePlus
                        className="mx-auto mb-3 text-primary"
                        size={22}
                      />
                      <p className="font-serif text-lg">
                        Conversas organizadas por checkpoint.
                      </p>
                    </TabsContent>
                    <TabsContent
                      value="members"
                      className="mt-4 rounded-lg border border-dashed border-border p-6 text-center"
                    >
                      <Avatar
                        name="Ana Martins"
                        src={portraits.ana}
                        className="mx-auto mb-3"
                      />
                      <p className="font-serif text-lg">
                        Pessoas que compartilham este ciclo.
                      </p>
                    </TabsContent>
                    <TabsContent
                      value="polls"
                      className="mt-4 rounded-lg border border-dashed border-border p-6 text-center"
                    >
                      <Layers className="mx-auto mb-3 text-primary" size={22} />
                      <p className="font-serif text-lg">
                        Escolhas feitas em comum.
                      </p>
                    </TabsContent>
                  </Tabs>
                </div>
              </div>
              <p className="mt-5 text-[10px] text-muted-foreground">
                Use as setas do teclado para navegar entre as abas.
              </p>
            </Specimen>
            <Specimen
              number="10"
              title="Modal"
              description="Confirmações cuidadosas e um formulário completo para conversar."
            >
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => setModal('post')}>
                  <MessageSquarePlus /> Nova discussão
                </Button>
                <Button variant="outline" onClick={() => setModal('confirm')}>
                  <Layers /> Abrir confirmação <ArrowUpRight />
                </Button>
              </div>
              <div className="mt-6 rounded-lg border border-border bg-muted p-4">
                <p className="section-kicker mb-2">PRG-04 / Novo post</p>
                <p className="text-xs leading-5 text-muted-foreground">
                  Título, conteúdo e limite de spoilers em um fluxo de
                  demonstração acessível.
                </p>
              </div>
            </Specimen>
            <Specimen
              number="11"
              title="Toast"
              description="Retornos discretos para sucesso, informação, aviso e erro."
            >
              <div className="mb-5 flex flex-wrap gap-3">
                <Button
                  variant="ghost"
                  onClick={() => notify('Tudo pronto para o próximo capítulo!')}
                >
                  <Bell /> Toast de sucesso
                </Button>
                <Button variant="outline" onClick={notifyExit}>
                  <LogOut /> Toast de saída
                </Button>
              </div>
              <div className="space-y-3">
                <Toast
                  title="História adicionada à sua biblioteca"
                  description="Seu próximo capítulo já tem um lugar reservado."
                />
                <Toast
                  variant="warning"
                  title="Você saiu do clube Leitores de Sci-Fi."
                  description="Seus posts anteriores permanecem no histórico."
                />
                <Toast
                  variant="info"
                  title="Um novo ciclo começa em breve"
                  description="Seu clube está preparando a próxima leitura."
                />
                <Toast
                  variant="error"
                  title="Não foi possível concluir a ação"
                  description="Tente novamente em alguns instantes."
                />
              </div>
            </Specimen>
          </div>
        </section>
        <div className="mt-8 flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/10 p-5">
          <ShieldCheck size={19} className="mt-0.5 shrink-0 text-accent" />
          <div>
            <p className="text-xs font-medium">
              Consistência em cada capítulo.
            </p>
            <p className="mt-1.5 text-[11px] leading-5 text-muted-foreground">
              Cores semânticas, foco visível e estados claros. Uma base para
              construir experiências que respeitam cada pessoa e cada história.
            </p>
          </div>
        </div>
        <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
          <p className="font-serif text-lg font-medium">
            CommonRoom<span className="text-primary">.</span>
          </p>
          <p className="text-[10px] text-muted-foreground">
            Design System v0.1.0 · Feito para compartilhar histórias.
          </p>
          <a
            href="#top"
            className="text-[10px] text-muted-foreground hover:text-foreground"
          >
            Voltar ao início ↑
          </a>
        </footer>
      </main>
      <Modal
        open={modal !== null}
        onOpenChange={(open) => {
          if (!open) setModal(null);
        }}
        title={
          modal === 'read'
            ? 'As escolhas que mudam o caminho'
            : modal === 'post'
              ? 'Começar uma nova discussão'
              : 'Excluir este clube?'
        }
        description={
          modal === 'read'
            ? 'Mariana Costa · Cap. 12 · Discussão de demonstração'
            : modal === 'post'
              ? 'PRG-04 · Defina até onde a conversa pode avançar sem revelar spoilers.'
              : 'Esta ação crítica é apenas um exemplo. Nenhuma alteração real será feita.'
        }
      >
        {modal === 'read' ? (
          <>
            <p className="py-3 text-sm leading-7 text-muted-foreground">
              Como as escolhas dos personagens transformam nossa percepção da
              história? Este espaço ilustra uma discussão liberada após o
              checkpoint.
            </p>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setModal(null)}>
                Fechar
              </Button>
            </div>
          </>
        ) : modal === 'post' ? (
          <form
            className="space-y-4 py-2"
            onSubmit={(event) => {
              event.preventDefault();
              setModal(null);
              setPostTitle('');
              setPostContent('');
              setPostBoundary('Sem spoiler até Cap. 12');
              notify('Discussão publicada nesta demonstração');
            }}
          >
            <Input
              label="Título da discussão"
              placeholder="O que você gostaria de conversar?"
              value={postTitle}
              onChange={(event) => setPostTitle(event.target.value)}
              required
              autoFocus
            />
            <Textarea
              label="Conteúdo"
              placeholder="Compartilhe sua ideia sem ultrapassar o checkpoint…"
              value={postContent}
              onChange={(event) => setPostContent(event.target.value)}
              required
              rows={5}
            />
            <div className="space-y-2">
              <label
                htmlFor="post-boundary"
                className="block text-xs font-medium"
              >
                Checkpoint / limite de spoilers
              </label>
              <select
                id="post-boundary"
                value={postBoundary}
                onChange={(event) => setPostBoundary(event.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option>Sem spoilers</option>
                <option>Sem spoiler até Cap. 12</option>
                <option>Sem spoiler até S02E05</option>
              </select>
            </div>
            <p className="flex items-center gap-2 text-[10px] text-muted-foreground">
              <ShieldCheck size={13} /> Demonstração: a publicação não será
              salva.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModal(null)}
              >
                Cancelar
              </Button>
              <Button type="submit">
                <Send /> Publicar
              </Button>
            </div>
          </form>
        ) : (
          <>
            <p className="py-3 text-sm leading-7 text-muted-foreground">
              Excluir um clube encerra seus ciclos e remove o acesso dos
              membros. Use esta ação somente quando tiver certeza.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setModal(null)}>
                Cancelar
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  setModal(null);
                  notify('Exclusão confirmada apenas nesta demonstração');
                }}
              >
                Excluir clube
              </Button>
            </div>
          </>
        )}
      </Modal>
      {notice && (
        <div className="fixed bottom-6 right-6 z-50 w-[min(360px,calc(100%-3rem))]">
          <Toast
            title={notice.title}
            description={notice.description}
            variant={notice.variant}
            onDismiss={() => setNotice(null)}
          />
        </div>
      )}
      {hydrated && (
        <span className="sr-only" data-testid="ready">
          Vitrine pronta
        </span>
      )}
    </div>
  );
}
