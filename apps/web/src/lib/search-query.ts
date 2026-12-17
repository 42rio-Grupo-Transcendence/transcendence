/** Preserve the current filters and category while resetting the result page. */
export function updateSearchQuery<T extends object>(
  previous: T,
  query: string,
) {
  return { ...previous, q: query || undefined, page: undefined };
}

export function showSearchSuggestions(query: string) {
  return query === '';
}
