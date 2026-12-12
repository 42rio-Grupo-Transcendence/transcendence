import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft, Plus, RotateCcw, X } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { toast } from 'sonner';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { GENRES } from '@/lib/onboarding';
import {
  AVATAR_ACCEPT,
  validateAvatarFile,
  validateProfile,
} from '@/lib/social-data';

export const Route = createFileRoute('/settings/profile')({
  head: () => ({
    meta: [
      { title: 'Editar perfil · CommonRoom' },
      {
        name: 'description',
        content:
          'Edite sua foto, nome, bio, interesses e privacidade no CommonRoom.',
      },
      { property: 'og:title', content: 'Editar perfil · CommonRoom' },
      {
        property: 'og:description',
        content:
          'Atualize como você aparece para clubes e amigos no CommonRoom.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: EditProfilePage,
});

function EditProfilePage() {
  const fileInput = useRef<HTMLInputElement>(null);
  const previewRef = useRef<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [defaultAvatar, setDefaultAvatar] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [name, setName] = useState('Ana Souza');
  const [username, setUsername] = useState('@ana');
  const [bio, setBio] = useState('Ficção científica, anime e clássicos');
  const [interests, setInterests] = useState<string[]>([
    'Ficção científica',
    'Anime',
    'Clássicos',
  ]);
  const [privacy, setPrivacy] = useState('Amigos');
  const [interestPickerOpen, setInterestPickerOpen] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; username?: string }>(
    {},
  );
  const [saving, setSaving] = useState(false);

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );

  const choosePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const error = validateAvatarFile(file);
    setPhotoError(error);
    if (error) return;
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const url = URL.createObjectURL(file);
    previewRef.current = url;
    setPreview(url);
    setDefaultAvatar(false);
  };

  const restoreAvatar = () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setPreview(null);
    setDefaultAvatar(true);
    setPhotoError(null);
    toast('Avatar padrão restaurado neste exemplo');
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors = validateProfile(name, username);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setSaving(true);
    window.setTimeout(() => {
      setSaving(false);
      toast.success('Perfil salvo neste exemplo', {
        description: 'As alterações não foram salvas permanentemente.',
      });
    }, 450);
  };

  const availableGenres = GENRES.filter((genre) => !interests.includes(genre));
  const avatarSrc = preview ?? (defaultAvatar ? undefined : '/images/ana.jpg');

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-2xl items-center px-4">
          <Link
            to="/u/$username"
            params={{ username: 'me' }}
            className="inline-flex items-center gap-1 rounded-md px-2 py-2 text-sm font-medium transition-colors hover:bg-primary/15 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4" aria-hidden="true" /> Editar perfil
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl px-5 py-7 sm:py-10">
        <h1 className="sr-only">Editar perfil</h1>
        <form
          onSubmit={submit}
          noValidate
          className="space-y-7 rounded-2xl border-border bg-card sm:border sm:p-7"
        >
          <section
            aria-labelledby="photo-title"
            className="flex flex-wrap items-center gap-4"
          >
            <Avatar
              name={name || 'Ana Souza'}
              src={avatarSrc}
              className="size-20 text-xl"
            />
            <div>
              <h2 id="photo-title" className="text-sm font-medium">
                Foto de perfil
              </h2>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInput.current?.click()}
                >
                  Trocar foto
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={restoreAvatar}
                  className="text-muted-foreground hover:bg-primary/15"
                >
                  <RotateCcw aria-hidden="true" /> Restaurar padrão
                </Button>
              </div>
              <input
                ref={fileInput}
                type="file"
                accept={AVATAR_ACCEPT}
                onChange={choosePhoto}
                className="sr-only"
                aria-label="Escolher nova foto de perfil"
              />
              <p className="mt-2 text-xs text-muted-foreground">
                JPG, PNG ou WebP · até 5 MB
              </p>
              {photoError && (
                <p role="alert" className="mt-2 text-xs text-destructive">
                  {photoError}
                </p>
              )}
            </div>
          </section>

          <div className="space-y-5">
            <Input
              label="Nome"
              value={name}
              onChange={(event) => setName(event.target.value)}
              error={errors.name}
              maxLength={80}
              autoComplete="name"
            />
            <div>
              <Input
                label="Nome de usuário"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                error={errors.username}
                maxLength={30}
                autoCapitalize="none"
                autoComplete="username"
              />
              {!errors.username && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Aparece na busca e nos convites.
                </p>
              )}
            </div>
            <div>
              <Textarea
                label="Bio"
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                maxLength={160}
              />
              <p className="mt-2 text-right text-xs text-muted-foreground">
                {bio.length}/160
              </p>
            </div>

            <section aria-labelledby="interests-title">
              <h2 id="interests-title" className="text-xs font-medium">
                Interesses
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {interests.map((interest) => (
                  <button
                    key={interest}
                    type="button"
                    aria-label={`Remover interesse ${interest}`}
                    onClick={() =>
                      setInterests((current) =>
                        current.filter((item) => item !== interest),
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {interest} <X className="size-3" aria-hidden="true" />
                  </button>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full border-dashed"
                  onClick={() => setInterestPickerOpen(true)}
                >
                  <Plus aria-hidden="true" /> Adicionar
                </Button>
              </div>
            </section>

            <div className="space-y-2">
              <label
                htmlFor="progress-privacy"
                className="block text-xs font-medium"
              >
                Quem vê meu progresso
              </label>
              <Select value={privacy} onValueChange={setPrivacy}>
                <SelectTrigger
                  id="progress-privacy"
                  className="h-10 bg-transparent"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {['Todos', 'Amigos', 'Apenas eu'].map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Button type="submit" loading={saving} className="h-11 w-full">
              Salvar
            </Button>
            <p className="mt-2 text-center text-[11px] text-muted-foreground">
              Demonstração: as alterações duram apenas nesta tela.
            </p>
            <Link
              to="/settings"
              className="mx-auto mt-5 block w-fit rounded-md px-2 py-1 text-center text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              Configurações da conta
            </Link>
          </div>
        </form>
      </main>

      <Dialog open={interestPickerOpen} onOpenChange={setInterestPickerOpen}>
        <DialogContent>
          <DialogTitle className="font-serif">Adicionar interesses</DialogTitle>
          <DialogDescription>
            Escolha gêneros para personalizar seu perfil e as recomendações.
          </DialogDescription>
          <div className="flex flex-wrap gap-2">
            {availableGenres.length > 0 ? (
              availableGenres.map((genre) => (
                <Button
                  key={genre}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() => setInterests((current) => [...current, genre])}
                >
                  <Plus aria-hidden="true" /> {genre}
                </Button>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                Todos os gêneros já foram adicionados.
              </p>
            )}
          </div>
          <Button type="button" onClick={() => setInterestPickerOpen(false)}>
            Concluir
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
