export interface AppNotification {
  id: string;
  period: 'HOJE' | 'ESTA SEMANA';
  kind:
    | 'poll'
    | 'checkpoint'
    | 'reply'
    | 'approved'
    | 'message'
    | 'schedule'
    | 'moderation';
  before: string;
  emphasis: string;
  after: string;
  time: string;
  read: boolean;
}

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'poll',
    period: 'HOJE',
    kind: 'poll',
    before: '',
    emphasis: 'Sci-Fi After Dark',
    after: ' abriu uma poll: qual o próximo título?',
    time: 'há 20 min',
    read: false,
  },
  {
    id: 'checkpoint',
    period: 'HOJE',
    kind: 'checkpoint',
    before: 'Checkpoint ',
    emphasis: 'Cap. 11–20',
    after: ' de Duna desbloqueado para você',
    time: 'há 1 h',
    read: false,
  },
  {
    id: 'reply',
    period: 'HOJE',
    kind: 'reply',
    before: '',
    emphasis: 'Leo',
    after: ' respondeu sua discussão “Primeiras impressões”',
    time: 'há 3 h',
    read: false,
  },
  {
    id: 'approved',
    period: 'ESTA SEMANA',
    kind: 'approved',
    before: 'Seu pedido para entrar em ',
    emphasis: 'Studio Ghibli Club',
    after: ' foi aprovado',
    time: 'ontem',
    read: true,
  },
  {
    id: 'message',
    period: 'ESTA SEMANA',
    kind: 'message',
    before: '',
    emphasis: 'Ana',
    after: ' te enviou uma mensagem',
    time: 'ontem',
    read: true,
  },
  {
    id: 'schedule',
    period: 'ESTA SEMANA',
    kind: 'schedule',
    before: 'Discussão de encerramento de Duna em 2 dias',
    emphasis: '',
    after: '',
    time: 'seg',
    read: true,
  },
  {
    id: 'moderation',
    period: 'ESTA SEMANA',
    kind: 'moderation',
    before: 'Um comentário seu foi ocultado. Veja o motivo e peça revisão.',
    emphasis: '',
    after: '',
    time: 'dom',
    read: true,
  },
];

export const unreadCount = (items: readonly AppNotification[]) =>
  items.filter((item) => !item.read).length;
export const filterNotifications = (
  items: readonly AppNotification[],
  unreadOnly: boolean,
) => items.filter((item) => !unreadOnly || !item.read);
export function markNotificationRead(
  items: AppNotification[],
  id: string,
): AppNotification[] {
  if (!items.some((item) => item.id === id && !item.read)) return items;
  return items.map((item) => (item.id === id ? { ...item, read: true } : item));
}
export function markAllNotificationsRead(
  items: AppNotification[],
): AppNotification[] {
  return unreadCount(items) === 0
    ? items
    : items.map((item) => (item.read ? item : { ...item, read: true }));
}
