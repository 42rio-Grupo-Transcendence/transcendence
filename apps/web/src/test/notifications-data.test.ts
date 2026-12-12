import { describe, expect, it } from 'vitest';
import {
  INITIAL_NOTIFICATIONS,
  filterNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  unreadCount,
} from '@/lib/notifications-data';

describe('Notificações SOC-05', () => {
  it('começa com três não lidas hoje e quatro lidas nesta semana', () => {
    expect(unreadCount(INITIAL_NOTIFICATIONS)).toBe(3);
    expect(
      INITIAL_NOTIFICATIONS.filter(
        (item) => item.period === 'ESTA SEMANA' && item.read,
      ),
    ).toHaveLength(4);
  });
  it('marcar uma atualiza o contador sem alterar as outras', () => {
    const next = markNotificationRead(INITIAL_NOTIFICATIONS, 'checkpoint');
    expect(unreadCount(next)).toBe(2);
    expect(next.find((item) => item.id === 'checkpoint')?.read).toBe(true);
    expect(next.find((item) => item.id === 'reply')?.read).toBe(false);
    expect(unreadCount(INITIAL_NOTIFICATIONS)).toBe(3);
  });
  it('marcar todas zera não lidas e mantém a lista completa', () => {
    const next = markAllNotificationsRead(INITIAL_NOTIFICATIONS);
    expect(unreadCount(next)).toBe(0);
    expect(filterNotifications(next, true)).toEqual([]);
    expect(filterNotifications(next, false)).toHaveLength(7);
  });
  it('o filtro não lidas só mostra notificações pendentes', () => {
    expect(
      filterNotifications(INITIAL_NOTIFICATIONS, true).map((item) => item.id),
    ).toEqual(['poll', 'checkpoint', 'reply']);
  });
});
