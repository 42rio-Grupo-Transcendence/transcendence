import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UpdateProgressDialog } from '@/components/ui/update-progress-dialog';
import {
  ProgressProvider,
  useProgress,
  DUNA_PROGRESS_KEY,
} from '@/components/app/progress-context';
import { getCycleDetail } from '@/lib/cycle-data';
afterEach(cleanup);
function dialog(current = 8) {
  const onSave = vi.fn(),
    onOpenChange = vi.fn();
  render(
    <UpdateProgressDialog
      open
      title="Duna"
      current={current}
      total={25}
      checkpoints={getCycleDetail('', '').checkpoints}
      onSave={onSave}
      onOpenChange={onOpenChange}
    />,
  );
  return { onSave, onOpenChange };
}
describe('PRG-01 edição', () => {
  it('inicia no progresso atual e só salva após confirmação', () => {
    const { onSave } = dialog();
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar progresso' }));
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Salvar progresso' }));
    expect(onSave).toHaveBeenCalledWith(9, false);
  });
  it('cancelar descarta edição', () => {
    const { onSave, onOpenChange } = dialog();
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar progresso' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onSave).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
  it('concluir salva 25 e conclusão', () => {
    const { onSave } = dialog();
    fireEvent.click(
      screen.getByRole('button', { name: 'Marcar como concluído' }),
    );
    expect(onSave).toHaveBeenCalledWith(25, true);
  });
  it('desabilita decremento em zero', () => {
    dialog(0);
    expect(
      screen.getByRole('button', { name: 'Diminuir progresso' }),
    ).toBeDisabled();
  });
  it('desabilita incremento em 25', () => {
    dialog(25);
    expect(
      screen.getByRole('button', { name: 'Aumentar progresso' }),
    ).toBeDisabled();
  });
  it('filme usa Não iniciado e Assistido', () => {
    const onSave = vi.fn();
    render(
      <UpdateProgressDialog
        open
        title="Filme"
        current={0}
        total={1}
        unidade="filme"
        onSave={onSave}
        onOpenChange={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('radio', { name: 'Assistido' }));
    fireEvent.click(screen.getByRole('button', { name: 'Salvar progresso' }));
    expect(onSave).toHaveBeenCalledWith(1, true);
  });
  it('percentual limita em 100', () => {
    render(
      <UpdateProgressDialog
        open
        title="Obra"
        current={100}
        total={25}
        unidade="percentual"
        onSave={vi.fn()}
        onOpenChange={vi.fn()}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Aumentar progresso' }),
    ).toBeDisabled();
  });
  it('episódios respeitam o total informado', () => {
    render(
      <UpdateProgressDialog
        open
        title="Série"
        current={12}
        total={12}
        unidade="episodio"
        onSave={vi.fn()}
        onOpenChange={vi.fn()}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Aumentar progresso' }),
    ).toBeDisabled();
  });
});
function Reader() {
  const { values, history, save } = useProgress();
  return (
    <>
      <p>
        {values[DUNA_PROGRESS_KEY]} ·{' '}
        {history['duna'] ? 'concluído' : 'em andamento'}
      </p>
      <button onClick={() => save(DUNA_PROGRESS_KEY, 'duna', 25, 25)}>
        Concluir
      </button>
    </>
  );
}
it('compartilha progresso e histórico entre consumidores', () => {
  render(
    <ProgressProvider>
      <Reader />
      <Reader />
    </ProgressProvider>,
  );
  fireEvent.click(screen.getAllByRole('button', { name: 'Concluir' })[0]!);
  expect(screen.getAllByText('25 · concluído')).toHaveLength(2);
});
