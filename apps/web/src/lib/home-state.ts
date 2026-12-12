export type HomeView = 'primeiro' | 'ativo';
export interface HomeSearch {
  modo?: 'personalizado' | 'popular';
  visao?: HomeView;
}

export function homeSearch(s: Record<string, unknown>): HomeSearch {
  const out: HomeSearch = {};
  if (s['modo'] === 'personalizado' || s['modo'] === 'popular')
    out.modo = s['modo'];
  if (s['visao'] === 'primeiro' || s['visao'] === 'ativo')
    out.visao = s['visao'];
  return out;
}

export function homeView(search: HomeSearch): HomeView {
  return search.visao ?? (search.modo ? 'primeiro' : 'ativo');
}

export function recommendationsEnabled(
  modo: HomeSearch['modo'],
  interests: readonly string[],
) {
  return modo !== 'popular' && interests.length > 0;
}
