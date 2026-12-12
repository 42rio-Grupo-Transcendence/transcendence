import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpoilerCard } from '@/components/ui/spoiler-card';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { ClubCard } from '@/components/ui/club-card';
import { MediaCard } from '@/components/ui/media-card';
afterEach(cleanup);
describe('CommonRoom rules', () => {
  it('never exposes the discussion title or text when locked', () => {
    const props = {
      locked: true as const,
      checkpoint: 'Capítulo 12',
      comments: 4,
      title: 'Segredo que não pode aparecer',
      author: 'Mariana',
      onRead: vi.fn(),
    };
    const { container } = render(<SpoilerCard {...props} />);
    expect(container).not.toHaveTextContent('Segredo que não pode aparecer');
    expect(container).not.toHaveTextContent('Mariana');
    expect(container).toHaveTextContent(
      'Libera no Capítulo 12 • 4 comentários',
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
  it('shows discussion metadata and a reading action when unlocked', () => {
    render(
      <SpoilerCard
        locked={false}
        checkpoint="Cap. 12"
        comments={4}
        title="As escolhas"
        author="Mariana"
        onRead={vi.fn()}
      />,
    );
    expect(screen.getByText('As escolhas')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ler discussão' })).toBeEnabled();
  });
  it('prevents actions while a button is loading', () => {
    render(<Button loading>Entrar</Button>);
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeDisabled();
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
  });
  it('automatically falls back to profile initials', () => {
    render(<Avatar name="Raquel Jacques" />);
    expect(screen.getByText('RJ')).toBeInTheDocument();
  });
  it.each([
    { privacy: 'Público' as const, action: 'Entrar no clube' },
    { privacy: 'Privado' as const, action: 'Solicitar entrada' },
    { privacy: 'Por Convite' as const, action: 'Aceitar convite' },
  ])('offers the correct action for a $privacy club', ({ privacy, action }) => {
    render(
      <ClubCard
        name="Clube de teste"
        description="Descrição de teste"
        privacy={privacy}
        members={12}
        currentType="Livro"
        currentWork="Duna"
        creatorName="raqueljacques"
        onAction={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: action })).toBeEnabled();
    expect(screen.getByText('Livro: Duna')).toBeInTheDocument();
    expect(screen.getByText('Criado por', { exact: false })).toHaveTextContent(
      '@raqueljacques',
    );
  });
  it('shows a placeholder with the media icon when no cover is set', () => {
    const { container } = render(
      <MediaCard
        title="Arcane"
        creator="Studio Fortiche"
        type="Série"
        rating={4.7}
        onAction={vi.fn()}
      />,
    );
    expect(container.querySelector('img')).not.toBeInTheDocument();
    expect(container).toHaveTextContent('Sem capa');
    expect(container).toHaveTextContent('Arcane');
    expect(
      container.querySelector('svg.lucide-clapperboard'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar Arcane' })).toBeEnabled();
  });
  it('renders the cover image instead of the placeholder', () => {
    render(
      <MediaCard
        title="Duna"
        creator="Frank Herbert"
        type="Livro"
        rating={4.8}
        cover="https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=600&h=900&q=80"
        onAction={vi.fn()}
      />,
    );
    expect(screen.getByAltText('Capa de Duna')).toBeInTheDocument();
    expect(screen.queryByText('Sem capa')).not.toBeInTheDocument();
  });
});
