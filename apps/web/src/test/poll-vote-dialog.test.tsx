import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PollVoteDialog } from '@/components/app/poll-vote-dialog';

afterEach(cleanup);

function renderPoll(
  vote: 'fundacao' | 'solaris' | 'hyperion' | null = null,
  onVote = vi.fn(),
) {
  const onSelect = vi.fn();
  render(
    <PollVoteDialog
      open
      onOpenChange={vi.fn()}
      selected={vote ?? 'fundacao'}
      onSelect={onSelect}
      vote={vote}
      onVote={onVote}
    />,
  );
  return { onSelect, onVote };
}

describe('Janela de votação rápida', () => {
  it('oculta as porcentagens antes do voto e mantém Fundação selecionada', () => {
    renderPoll();
    expect(screen.getByRole('radio', { name: 'Fundação' })).toBeChecked();
    expect(screen.queryByText('53%')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Votar' })).toBeEnabled();
  });

  it('mostra os resultados parciais após o voto', () => {
    renderPoll('fundacao');
    expect(screen.getByText('53%')).toBeInTheDocument();
    expect(screen.getByText('8 votos')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Alterar voto' })).toBeDisabled();
  });

  it('permite selecionar outro título para alterar o voto', () => {
    const { onSelect } = renderPoll('fundacao');
    fireEvent.click(screen.getByRole('radio', { name: 'Solaris' }));
    expect(onSelect).toHaveBeenCalledWith('solaris');
  });

  it('habilita Alterar voto somente com uma nova seleção', () => {
    const onVote = vi.fn();
    renderPoll('fundacao', onVote);
    cleanup();
    render(
      <PollVoteDialog
        open
        onOpenChange={vi.fn()}
        selected="solaris"
        onSelect={vi.fn()}
        vote="fundacao"
        onVote={onVote}
      />,
    );
    const button = screen.getByRole('button', { name: 'Alterar voto' });
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(onVote).toHaveBeenCalledOnce();
  });
});
