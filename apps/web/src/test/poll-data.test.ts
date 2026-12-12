import { describe, expect, it } from 'vitest';
import { getPollResults, isPollOptionId, pollSummary } from '@/lib/poll-data';

describe('Votação rápida CLB-10', () => {
  it('mantém os votos anteriores fora do resultado antes da participação', () => {
    const result = getPollResults(null);
    expect(result.total).toBe(14);
    expect(result.options.map((option) => option.votes)).toEqual([7, 4, 3]);
    expect(pollSummary(null)).toBe('Vote até 14 de dezembro');
  });

  it('registra Fundação com 53%, 8 votos e total de 15', () => {
    const result = getPollResults('fundacao');
    expect(
      result.options.map((option) => [option.percent, option.votes]),
    ).toEqual([
      [53, 8],
      [27, 4],
      [20, 3],
    ]);
    expect(result.total).toBe(15);
    expect(pollSummary('fundacao')).toBe('Você votou em Fundação · 15 votos');
  });

  it('transfere o voto sem aumentar o total ao mudar para Solaris', () => {
    const result = getPollResults('solaris');
    expect(result.options.map((option) => option.votes)).toEqual([7, 5, 3]);
    expect(result.total).toBe(15);
    expect(pollSummary('solaris')).toBe('Você votou em Solaris · 15 votos');
  });

  it('aceita somente identificadores das três opções', () => {
    expect(isPollOptionId('hyperion')).toBe(true);
    expect(isPollOptionId('duna')).toBe(false);
  });
});
