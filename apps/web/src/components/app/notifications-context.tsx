import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  INITIAL_NOTIFICATIONS,
  markAllNotificationsRead,
  markNotificationRead,
  unreadCount,
  type AppNotification,
} from '@/lib/notifications-data';

interface NotificationsValue {
  items: AppNotification[];
  unread: number;
  markRead: (id: string) => void;
  markAllRead: () => void;
}
const NotificationsContext = createContext<NotificationsValue | null>(null);
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState(INITIAL_NOTIFICATIONS);
  const markRead = useCallback(
    (id: string) => setItems((current) => markNotificationRead(current, id)),
    [],
  );
  const markAllRead = useCallback(() => setItems(markAllNotificationsRead), []);
  const value = useMemo(
    () => ({ items, unread: unreadCount(items), markRead, markAllRead }),
    [items, markRead, markAllRead],
  );
  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}
export function useNotifications() {
  const value = useContext(NotificationsContext);
  if (!value)
    throw new Error(
      'useNotifications must be used within NotificationsProvider',
    );
  return value;
}
