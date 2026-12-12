export const MEDIA_TYPES = ['Livros', 'Filmes', 'Séries', 'Animes'] as const;
export const GENRES = [
  'Ficção científica',
  'Fantasia',
  'Drama',
  'Mistério',
  'Romance',
  'Terror',
  'Comédia',
  'Clássicos',
  'Não ficção',
] as const;

export function selectionLabel(n: number) {
  if (n === 0) return 'Nenhum selecionado';
  return n === 1 ? '1 selecionado' : `${n} selecionados`;
}

export const PREFS_KEY = 'commonroom:interests';
