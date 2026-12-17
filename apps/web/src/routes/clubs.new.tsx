import { createFileRoute, useRouter } from '@tanstack/react-router';
import { useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, BookOpen, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogHeader,
} from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { useMyClubs } from '@/components/app/my-clubs-context';
import {
  createClubSchema,
  REFERENCE_MEDIA,
  referenceMedia,
} from '@/lib/create-club-rules';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/clubs/new')({
  validateSearch: (s: Record<string, unknown>): { mediaId?: string } =>
    referenceMedia(s['mediaId']) ? { mediaId: String(s['mediaId']) } : {},
  head: () => ({
    meta: [
      { title: 'Criar clube · CommonRoom' },
      {
        name: 'description',
        content:
          'Crie um clube demonstrativo com obra de referência, idioma, privacidade e regras.',
      },
      { property: 'og:title', content: 'Criar clube · CommonRoom' },
      {
        property: 'og:description',
        content:
          'Um novo espaço para compartilhar histórias, com um ciclo no próximo passo.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: CreateClubPage,
});

const PRIVACY = [
  {
    value: 'public',
    label: 'Público',
    hint: 'Qualquer pessoa entra. Membros podem convidar amigos.',
  },
  {
    value: 'private',
    label: 'Privado',
    hint: 'Pedidos de entrada são aprovados por você ou moderadores.',
  },
  {
    value: 'invite',
    label: 'Por convite',
    hint: 'Só entra quem você ou moderadores convidarem.',
  },
] as const;

function CreateClubPage() {
  const { mediaId = '' } = Route.useSearch();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const { createClub } = useMyClubs();
  const [form, setForm] = useState({
    name: '',
    description: '',
    language: 'Português',
    privacy: 'public',
    rules: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [picker, setPicker] = useState(false);
  const pickerButton = useRef<HTMLButtonElement>(null);
  const [saving, setSaving] = useState(false);
  const media = referenceMedia(mediaId);
  const back = () => {
    if (router.history.canGoBack()) router.history.back();
    else void navigate({ to: '/clubs' });
  };
  const choose = (id: string) => {
    void navigate({
      to: '/clubs/new',
      search: id ? { mediaId: id } : {},
      replace: true,
      resetScroll: false,
    });
    setPicker(false);
  };
  const field = (key: string, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: '' }));
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    const result = createClubSchema.safeParse({ ...form, mediaId });
    if (!result.success) {
      const next: Record<string, string> = {};
      for (const issue of result.error.issues)
        next[String(issue.path[0])] ??= issue.message;
      setErrors(next);
      return;
    }
    setSaving(true);
    try {
      const id = createClub(result.data);
      toast.success('Clube criado com sucesso!');
      await navigate({
        to: '/clubs/$id',
        params: { id },
        search: { view: 'moderator' },
      });
    } catch {
      toast.error(
        'Não foi possível criar o clube demonstrativo. Tente novamente.',
      );
      setSaving(false);
    }
  };
  return (
    <div className="mx-auto max-w-2xl px-4 py-5 md:px-8 md:py-8">
      <button
        type="button"
        onClick={back}
        className="mb-5 hidden items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-primary/15 hover:text-foreground md:inline-flex"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Voltar
      </button>
      <h1 className="mb-6 hidden font-serif text-3xl font-semibold md:block">
        Novo clube
      </h1>
      <form onSubmit={submit} noValidate className="space-y-5">
        <section
          aria-label="Obra de referência"
          className="flex items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-sm"
        >
          {media ? (
            <img
              src={media.cover}
              alt={`Capa de ${media.title}`}
              width={40}
              height={60}
              fetchPriority="high"
              className="h-15 w-10 shrink-0 rounded-md object-cover"
            />
          ) : (
            <span className="flex h-15 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
              <BookOpen className="size-5 text-primary" aria-hidden />
            </span>
          )}
          <div className="min-w-0 flex-1">
            {media ? (
              <>
                <p className="text-[10px] font-semibold tracking-wide text-accent dark:text-primary">
                  OBRA DE REFERÊNCIA
                </p>
                <p className="font-semibold">{media.title}</p>
                <p className="text-xs text-muted-foreground">
                  {media.by} · {media.kind}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Obra de referência (opcional)
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setPicker(true)}
            ref={pickerButton}
            className="shrink-0 rounded-md px-2 py-2 text-xs font-medium underline underline-offset-4 transition-colors hover:bg-primary/15"
          >
            {media ? 'Trocar' : 'Selecionar obra'}
          </button>
        </section>
        <Input
          label="Nome do clube *"
          placeholder="Ex.: Leitores de Duna"
          value={form.name}
          onChange={(e) => field('name', e.target.value)}
          maxLength={100}
          required
          error={errors['name']}
        />
        <Textarea
          label="Descrição *"
          placeholder="Sobre o que é o clube e como ele funciona"
          value={form.description}
          onChange={(e) => field('description', e.target.value)}
          maxLength={2000}
          required
          error={errors['description'] ?? ''}
        />
        <div className="space-y-2">
          <label id="club-language-label" className="block text-xs font-medium">
            Idioma
          </label>
          <Select
            value={form.language}
            onValueChange={(v) => field('language', v)}
          >
            <SelectTrigger
              aria-labelledby="club-language-label"
              className="h-10 rounded-lg"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {['Português', 'Inglês', 'Espanhol', 'Multilíngue'].map(
                (language) => (
                  <SelectItem key={language} value={language}>
                    {language}
                  </SelectItem>
                ),
              )}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <p id="club-privacy-label" className="text-xs font-medium">
            Privacidade *
          </p>
          <RadioGroup
            value={form.privacy}
            onValueChange={(v) => field('privacy', v)}
            aria-labelledby="club-privacy-label"
          >
            {PRIVACY.map((option) => (
              <label
                key={option.value}
                className={cn(
                  'flex cursor-pointer items-start gap-3 rounded-xl border bg-card p-3 transition-colors hover:bg-primary/10',
                  form.privacy === option.value
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                    : 'border-border',
                )}
              >
                <RadioGroupItem
                  value={option.value}
                  aria-label={option.label}
                  className="mt-0.5 shrink-0"
                />
                <span>
                  <span className="block text-sm font-medium">
                    {option.label}
                  </span>
                  <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">
                    {option.hint}
                  </span>
                </span>
              </label>
            ))}
          </RadioGroup>
        </div>
        <div className="space-y-2">
          <Textarea
            label="Regras"
            placeholder="Ex.: o chat geral é sem spoilers"
            value={form.rules}
            onChange={(e) => field('rules', e.target.value)}
            maxLength={2000}
            aria-describedby="club-rules-hint"
            error={errors['rules'] ?? ''}
          />
          <p id="club-rules-hint" className="text-xs text-muted-foreground">
            O chat geral do clube é sempre sem spoilers.
          </p>
        </div>
        <div className="rounded-xl border border-dashed border-border bg-card/60 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles className="size-4 text-primary" aria-hidden />O ciclo vem
            no próximo passo
          </p>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            {media
              ? `Depois de criar o clube, você abre o primeiro ciclo com ${media.title} já selecionada.`
              : 'Depois de criar o clube, você poderá abrir o primeiro ciclo.'}
          </p>
        </div>
        <div className="space-y-2">
          <Button type="submit" disabled={saving} className="h-11 w-full">
            {saving ? 'Criando…' : 'Criar clube'}
          </Button>
          <button
            type="button"
            onClick={back}
            className="mx-auto block rounded-md px-5 py-2 text-sm underline underline-offset-4 transition-colors hover:bg-primary/15"
          >
            Cancelar
          </button>
        </div>
        <p className="text-center text-xs leading-5 text-muted-foreground">
          Demonstração: o clube fica disponível apenas durante esta navegação e
          desaparece ao recarregar.
        </p>
      </form>
      <Dialog open={picker} onOpenChange={setPicker}>
        <DialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            pickerButton.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">
              Selecionar obra
            </DialogTitle>
            <DialogDescription>
              Escolha uma obra de referência. O primeiro ciclo será aberto em
              outro passo.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {REFERENCE_MEDIA.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => choose(item.id)}
                aria-pressed={mediaId === item.id}
                className="flex w-full items-center gap-3 rounded-lg border border-border p-2 text-left transition-colors hover:border-primary hover:bg-primary/10"
              >
                <img
                  src={item.cover}
                  alt=""
                  width={32}
                  height={48}
                  className="h-12 w-8 shrink-0 rounded object-cover"
                />
                <span>
                  <span className="block text-sm font-semibold">
                    {item.title}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {item.by} · {item.kind}
                  </span>
                </span>
              </button>
            ))}
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={() => choose('')}
            >
              Nenhuma por enquanto
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
