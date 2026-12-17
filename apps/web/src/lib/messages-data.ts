import { PROFILE_DIRECTORY, type Person } from './social-data';

export type ChatState = 'connected' | 'reconnecting' | 'unfriended';
export interface ChatMessage {
  id: string;
  text: string;
  time: string;
  direction: 'incoming' | 'outgoing';
}
export interface Conversation {
  id: string;
  messages: ChatMessage[];
  unread: number;
  time: string;
}
export const INITIAL_CONVERSATIONS: Conversation[] = [
  {
    id: 'ana',
    unread: 2,
    time: '10:42',
    messages: [
      {
        id: 'ana-1',
        text: 'Oi! Comecei Duna com o Sci-Fi After Dark. Que universo incrível!',
        time: '10:35',
        direction: 'incoming',
      },
      {
        id: 'ana-2',
        text: 'Também estou lendo! Vou no capítulo 8, sem pressa.',
        time: '10:38',
        direction: 'outgoing',
      },
      {
        id: 'ana-3',
        text: 'Quero muito trocar impressões no clube, sem spoilers 😊',
        time: '10:41',
        direction: 'incoming',
      },
      {
        id: 'ana-4',
        text: 'Você já chegou no checkpoint?',
        time: '10:42',
        direction: 'incoming',
      },
    ],
  },
  {
    id: 'leo',
    unread: 0,
    time: 'ontem',
    messages: [
      {
        id: 'leo-1',
        text: 'Vou propor Fundação na poll',
        time: '18:20',
        direction: 'incoming',
      },
    ],
  },
  {
    id: 'bia',
    unread: 0,
    time: 'seg',
    messages: [
      {
        id: 'bia-1',
        text: 'valeu pela dica!',
        time: '09:15',
        direction: 'outgoing',
      },
    ],
  },
];
export function getChatPerson(id: string): Person | undefined {
  const person = PROFILE_DIRECTORY.find((item) => item.id === id);
  if (!person) return undefined;
  // Presence belongs to this illustrative messaging scenario, not a live service.
  return { ...person, online: id === 'ana' || id === 'leo' };
}
export function conversationPreview(conversation: Conversation): string {
  const last = conversation.messages.at(-1);
  return last
    ? `${last.direction === 'outgoing' ? 'Você: ' : ''}${last.text}`
    : 'Comece uma conversa';
}
function normalize(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}
export function filterConversations(
  conversations: Conversation[],
  query: string,
): Conversation[] {
  const term = normalize(query.trim());
  return conversations.filter((conversation) =>
    normalize(
      `${getChatPerson(conversation.id)?.name ?? ''} ${conversation.messages.map((message) => message.text).join(' ')}`,
    ).includes(term),
  );
}
export function markConversationRead(
  conversations: Conversation[],
  id: string,
): Conversation[] {
  if (
    !conversations.some(
      (conversation) => conversation.id === id && conversation.unread > 0,
    )
  )
    return conversations;
  return conversations.map((conversation) =>
    conversation.id === id && conversation.unread > 0
      ? { ...conversation, unread: 0 }
      : conversation,
  );
}
export function ensureConversation(
  conversations: Conversation[],
  id: string,
): Conversation[] {
  if (
    conversations.some((conversation) => conversation.id === id) ||
    !getChatPerson(id)
  )
    return conversations;
  return [...conversations, { id, messages: [], unread: 0, time: 'agora' }];
}
export function canSendMessage(
  state: ChatState,
  isFriend: boolean,
  text: string,
): boolean {
  return state === 'connected' && isFriend && text.trim().length > 0;
}
export function sendChatMessage(
  conversations: Conversation[],
  id: string,
  text: string,
  state: ChatState,
  isFriend: boolean,
  messageId: string,
  time: string,
): Conversation[] {
  if (!canSendMessage(state, isFriend, text)) return conversations;
  return ensureConversation(conversations, id).map((conversation) =>
    conversation.id === id
      ? {
          ...conversation,
          time,
          messages: [
            ...conversation.messages,
            { id: messageId, text: text.trim(), time, direction: 'outgoing' },
          ],
        }
      : conversation,
  );
}
export function messagesSearch(search: Record<string, unknown>): {
  conversation?: string;
} {
  return typeof search['conversation'] === 'string' && search['conversation']
    ? { conversation: search['conversation'] }
    : {};
}
