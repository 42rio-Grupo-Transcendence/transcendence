import type { Checkpoint } from '@/lib/cycle-data';

export type ProgressUnit = 'capitulo' | 'percentual' | 'episodio' | 'filme';
export function clampProgress(value: number, total: number) {
  return Math.min(
    Math.max(Math.trunc(Number.isFinite(value) ? value : 0), 0),
    Math.max(0, total),
  );
}
export function unlockedCheckpoints(
  current: number,
  next: number,
  checkpoints: Checkpoint[],
) {
  return checkpoints.filter((cp) => cp.from > current && cp.from <= next);
}
export function progressPreview(
  current: number,
  next: number,
  checkpoints: Checkpoint[],
  title: string,
) {
  if (next < current)
    return {
      kind: 'warning',
      text: 'Reduzir o progresso voltará a ocultar discussões acima deste capítulo.',
    };
  const unlocked = unlockedCheckpoints(current, next, checkpoints);
  const latest = unlocked[unlocked.length - 1];
  if (latest)
    return {
      kind: 'unlock',
      text: `Ao salvar, você libera o checkpoint ${latest.title} e a sala ao vivo dele.`,
    };
  const upcoming = checkpoints.find((cp) => cp.from > next);
  if (upcoming)
    return {
      kind: 'waiting',
      text: `Faltam ${upcoming.from - next} capítulos para liberar o próximo checkpoint (${upcoming.title}).`,
    };
  return {
    kind: 'waiting',
    text: `Todos os checkpoints de ${title} estão liberados neste progresso.`,
  };
}
