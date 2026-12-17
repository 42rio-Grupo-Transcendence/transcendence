import { describe, expect, it } from 'vitest';
import {
  QUICK_SUGGESTIONS,
  resultsLabel,
  searchClubs,
  searchMedia,
  searchPeople,
  type Filters,
} from '@/lib/search-data';
const base: Filters = {
  q: 'ficção científica',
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
describe('busca', () => {
  it('encontra as 4 mídias de ficção científica', () =>
    expect(searchMedia(base)).toHaveLength(4));
  it('filtra por tipo Filmes', () =>
    expect(
      searchMedia({ ...base, tipo: 'Filmes' }).map((m) => m.title),
    ).toEqual(['A Chegada']));
  it('ano antes de 2000', () =>
    expect(searchMedia({ ...base, ano: 'classicos' }).map((m) => m.id)).toEqual(
      ['duna', 'neuromancer'],
    ));
  it('clubes privados', () =>
    expect(
      searchClubs({ ...base, q: '', privacidade: 'Privado' }),
    ).toHaveLength(1));
  it('pessoas online', () =>
    expect(
      searchPeople({ ...base, q: '', status: 'online' }).map((p) => p.name),
    ).toEqual(['Ana', 'Bia']));
  it('sem resultados', () =>
    expect(searchMedia({ ...base, q: 'zzz' })).toHaveLength(0));
  it('contador', () => expect(resultsLabel(4)).toBe('4 resultados'));
  it('aba Pessoas não tem sugestões rápidas', () =>
    expect(QUICK_SUGGESTIONS.pessoas).toBeUndefined());
  it('sugestões de Mídias são obras', () =>
    expect(QUICK_SUGGESTIONS.midias).toEqual({
      chips: ['Ficção científica', 'Duna', 'A Chegada'],
      hint: 'Ou use os filtros acima para explorar o catálogo.',
    }));
  it('sugestões de Clubes são comunidades', () =>
    expect(QUICK_SUGGESTIONS.clubes).toEqual({
      chips: ['Sci-Fi After Dark', 'Studio Ghibli', 'Clássicos'],
      hint: 'Ou use os filtros acima para encontrar um clube.',
    }));
});
