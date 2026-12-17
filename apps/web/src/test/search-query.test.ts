import { describe, expect, it } from 'vitest';
import { showSearchSuggestions, updateSearchQuery } from '@/lib/search-query';

describe('Busca unificada', () => {
  it('atualiza o termo em tempo real mantendo a categoria e os filtros', () => {
    expect(
      updateSearchQuery({ type: 'pessoas', status: 'online', page: 3 }, 'Ana'),
    ).toEqual({
      type: 'pessoas',
      status: 'online',
      page: undefined,
      q: 'Ana',
    });
  });
  it('limpa o termo e a paginação sem remover os filtros', () => {
    expect(
      updateSearchQuery({ q: 'Duna', tipo: 'Livros', page: 2 }, ''),
    ).toEqual({
      q: undefined,
      tipo: 'Livros',
      page: undefined,
    });
  });
  it('mostra sugestões somente quando o termo está vazio', () => {
    expect(showSearchSuggestions('')).toBe(true);
    expect(showSearchSuggestions('Duna')).toBe(false);
    expect(showSearchSuggestions('termo sem resultados')).toBe(false);
    expect(showSearchSuggestions(' ')).toBe(false);
  });
});
