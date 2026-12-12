import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  INITIAL_CONVERSATIONS,
  ensureConversation,
  markConversationRead,
  sendChatMessage,
  type ChatState,
  type Conversation,
} from '@/lib/messages-data';
import { useSocial } from './social-context';
interface MessagesValue {
  conversations: Conversation[];
  read: (id: string) => void;
  open: (id: string) => void;
  send: (id: string, text: string, state: ChatState) => void;
}
const MessagesContext = createContext<MessagesValue | null>(null);
export function MessagesProvider({ children }: { children: ReactNode }) {
  const [conversations, setConversations] = useState(INITIAL_CONVERSATIONS);
  const { friends } = useSocial();
  const read = useCallback(
    (id: string) =>
      setConversations((current) => markConversationRead(current, id)),
    [],
  );
  const value = useMemo<MessagesValue>(
    () => ({
      conversations,
      read,
      open: (id) =>
        setConversations((current) => ensureConversation(current, id)),
      send: (id, text, state) => {
        const isFriend = friends.some((friend) => friend.id === id);
        const time = new Date().toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
        });
        setConversations((current) =>
          sendChatMessage(
            current,
            id,
            text,
            state,
            isFriend,
            crypto.randomUUID(),
            time,
          ),
        );
      },
    }),
    [conversations, friends, read],
  );
  return (
    <MessagesContext.Provider value={value}>
      {children}
    </MessagesContext.Provider>
  );
}
export function useMessages() {
  const value = useContext(MessagesContext);
  if (!value) throw new Error('useMessages requires MessagesProvider');
  return value;
}
