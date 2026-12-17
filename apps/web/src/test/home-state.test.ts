import { describe, expect, it } from 'vitest';
import { homeSearch, homeView, recommendationsEnabled } from '@/lib/home-state';

describe('Home de primeiro acesso', () => {
  it('preserva a Home ativa sem contexto de primeiro acesso', () => {
    expect(homeView(homeSearch({}))).toBe('ativo');
  });
  it('abre primeiro acesso após concluir interesses', () => {
    expect(homeView(homeSearch({ modo: 'personalizado' }))).toBe('primeiro');
  });
  it('abre primeiro acesso após pular interesses', () => {
    expect(homeView(homeSearch({ modo: 'popular' }))).toBe('primeiro');
  });
  it('permite alternar para usuário ativo sem perder personalização', () => {
    const search = homeSearch({ modo: 'personalizado', visao: 'ativo' });
    expect(homeView(search)).toBe('ativo');
    expect(recommendationsEnabled(search.modo, ['Fantasia'])).toBe(true);
  });
  it('mostra recomendados quando há interesses', () => {
    expect(recommendationsEnabled('personalizado', ['Ficção científica'])).toBe(
      true,
    );
  });
  it('mostra populares sem interesses', () => {
    expect(recommendationsEnabled('personalizado', [])).toBe(false);
  });
  it('mostra populares quando o onboarding é pulado', () => {
    expect(recommendationsEnabled('popular', ['Fantasia'])).toBe(false);
  });
});
