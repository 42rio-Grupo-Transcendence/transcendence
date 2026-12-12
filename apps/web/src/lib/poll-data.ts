export const POLL_OPTIONS = [
  {
    id: 'fundacao',
    title: 'Fundação',
    author: 'Isaac Asimov',
    cover:
      'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=160&h=240&q=80',
  },
  {
    id: 'solaris',
    title: 'Solaris',
    author: 'Stanisław Lem',
    cover:
      'https://images.unsplash.com/photo-1439405326854-014607f694d7?auto=format&fit=crop&w=160&h=240&q=80',
  },
  {
    id: 'hyperion',
    title: 'Hyperion',
    author: 'Dan Simmons',
    cover:
      'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=160&h=240&q=80',
  },
] as const;

export type PollOptionId = (typeof POLL_OPTIONS)[number]['id'];

const BASE_VOTES: Record<PollOptionId, number> = {
  fundacao: 7,
  solaris: 4,
  hyperion: 3,
};

export function isPollOptionId(value: string): value is PollOptionId {
  return POLL_OPTIONS.some((option) => option.id === value);
}

export function getPollResults(vote: PollOptionId | null) {
  const options = POLL_OPTIONS.map((option) => {
    const votes = BASE_VOTES[option.id] + (vote === option.id ? 1 : 0);
    return { ...option, votes };
  });
  const total = options.reduce((sum, option) => sum + option.votes, 0);
  return {
    total,
    options: options.map((option) => ({
      ...option,
      percent: Math.round((option.votes / total) * 100),
    })),
  };
}

export function pollSummary(vote: PollOptionId | null) {
  if (!vote) return 'Vote até 14 de dezembro';
  const option = POLL_OPTIONS.find((item) => item.id === vote);
  return `Você votou em ${option?.title} · ${getPollResults(vote).total} votos`;
}
