export type CycleStatus = 'scheduled' | 'active' | 'closed';
export type CycleUnit = 'chapter' | 'film';

export const STATUS_LABEL: Record<CycleStatus, string> = {
  scheduled: 'Agendado',
  active: 'Em andamento',
  closed: 'Encerrado',
};

export interface Checkpoint {
  id: string;
  title: string;
  /** Chapter needed to unlock (books); films use `watched` instead. */
  from: number;
  unlockedNote: string;
}

export interface CycleDetail {
  id: string;
  clubId: string;
  clubName: string;
  title: string;
  cover: string;
  unit: CycleUnit;
  status: CycleStatus;
  totalChapters: number;
  checkpoints: Checkpoint[];
  schedule: { label: string; value: string }[];
}

const DUNA: CycleDetail = {
  id: 'duna',
  clubId: 'sci-fi-after-dark',
  clubName: 'Sci-Fi After Dark',
  title: 'Duna',
  cover: '/images/duna.jpg',
  unit: 'chapter',
  status: 'active',
  totalChapters: 25,
  checkpoints: [
    {
      id: '1',
      title: 'Cap. 1–10',
      from: 1,
      unlockedNote: '3 discussões · sala ao vivo',
    },
    { id: '2', title: 'Cap. 11–20', from: 11, unlockedNote: '2 discussões' },
    {
      id: '3',
      title: 'Cap. 21 ao fim',
      from: 21,
      unlockedNote: 'Discussão de encerramento',
    },
  ],
  schedule: [
    { label: 'Início', value: '01 de dezembro' },
    { label: 'Prazo Cap. 1–10', value: '10 de dezembro' },
    { label: 'Discussão de encerramento', value: '28 de dezembro · 20:00' },
    { label: 'Fim', value: '30 de dezembro' },
  ],
};

/** Duna keeps unknown demo links useful until real cycles exist. */
export function getCycleDetail(_clubId: string, _cycleId: string): CycleDetail {
  return DUNA;
}

/** Q14: film cycles only have pre- and post-film checkpoints. */
export const FILM_CHECKPOINTS = [
  { id: 'pre', title: 'Pré-filme', locked: false, note: 'Liberado' },
  {
    id: 'pos',
    title: 'Pós-filme',
    locked: true,
    note: 'Libera ao marcar Assistido',
  },
];

export function isCheckpointUnlocked(cp: Checkpoint, chapter: number) {
  return chapter >= cp.from;
}

export function progressPercent(chapter: number, total: number) {
  if (total <= 0) return 0;
  return Math.round((Math.min(Math.max(chapter, 0), total) / total) * 100);
}
