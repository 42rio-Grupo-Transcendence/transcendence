import { describe, expect, it } from 'vitest';
import {
  INITIAL_CONVERSATIONS,
  canSendMessage,
  conversationPreview,
  ensureConversation,
  filterConversations,
  getChatPerson,
  markConversationRead,
  sendChatMessage,
} from '@/lib/messages-data';

describe('Mensagens diretas', () => {
  it('filtra pelo nome do amigo ou trecho de mensagem', () => {
    expect(
      filterConversations(INITIAL_CONVERSATIONS, 'ANA').map((item) => item.id),
    ).toEqual(['ana']);
    expect(
      filterConversations(INITIAL_CONVERSATIONS, 'fundacao').map(
        (item) => item.id,
      ),
    ).toEqual(['leo']);
    expect(filterConversations(INITIAL_CONVERSATIONS, 'inexistente')).toEqual(
      [],
    );
    expect(filterConversations(INITIAL_CONVERSATIONS, '')).toHaveLength(3);
  });
  it('abrir Ana zera só as duas mensagens não lidas dela', () => {
    expect(INITIAL_CONVERSATIONS[0]?.unread).toBe(2);
    const next = markConversationRead(INITIAL_CONVERSATIONS, 'ana');
    expect(next.find((item) => item.id === 'ana')?.unread).toBe(0);
    expect(next.find((item) => item.id === 'leo')).toBe(
      INITIAL_CONVERSATIONS[1],
    );
    expect(INITIAL_CONVERSATIONS[0]?.unread).toBe(2);
    expect(markConversationRead(next, 'ana')).toBe(next);
  });
  it('enviar adiciona imediatamente o texto e atualiza prévia e horário', () => {
    const next = sendChatMessage(
      INITIAL_CONVERSATIONS,
      'ana',
      '  Cheguei ao capítulo 10!  ',
      'connected',
      true,
      'new-1',
      '11:00',
    );
    const ana = next.find((item) => item.id === 'ana');
    expect(ana?.messages).toHaveLength(5);
    expect(ana?.messages.at(-1)).toEqual({
      id: 'new-1',
      text: 'Cheguei ao capítulo 10!',
      direction: 'outgoing',
      time: '11:00',
    });
    expect(ana?.time).toBe('11:00');
    expect(ana && conversationPreview(ana)).toBe(
      'Você: Cheguei ao capítulo 10!',
    );
  });
  it('reconectando desabilita envio e não altera histórico', () => {
    expect(canSendMessage('reconnecting', true, 'Oi')).toBe(false);
    expect(
      sendChatMessage(
        INITIAL_CONVERSATIONS,
        'ana',
        'Oi',
        'reconnecting',
        true,
        'blocked',
        '11:00',
      ),
    ).toBe(INITIAL_CONVERSATIONS);
  });
  it('amizade desfeita preserva o histórico somente leitura mesmo no estado normal', () => {
    expect(canSendMessage('unfriended', true, 'Oi')).toBe(false);
    expect(canSendMessage('connected', false, 'Oi')).toBe(false);
    expect(
      sendChatMessage(
        INITIAL_CONVERSATIONS,
        'ana',
        'Oi',
        'connected',
        false,
        'blocked',
        '11:00',
      ),
    ).toBe(INITIAL_CONVERSATIONS);
  });
  it('não permite mensagem vazia nem só espaços', () => {
    expect(canSendMessage('connected', true, '  ')).toBe(false);
    expect(canSendMessage('connected', true, 'Oi')).toBe(true);
  });
  it('nova mensagem abre a conversa existente sem duplicá-la', () => {
    expect(ensureConversation(INITIAL_CONVERSATIONS, 'ana')).toBe(
      INITIAL_CONVERSATIONS,
    );
    expect(ensureConversation(INITIAL_CONVERSATIONS, 'caio').at(-1)).toEqual({
      id: 'caio',
      messages: [],
      unread: 0,
      time: 'agora',
    });
  });
  it('usa Ana e Leo online, Bia offline e rejeita desconhecidos', () => {
    expect(getChatPerson('ana')?.online).toBe(true);
    expect(getChatPerson('leo')?.online).toBe(true);
    expect(getChatPerson('bia')?.online).toBe(false);
    expect(getChatPerson('desconhecido')).toBeUndefined();
  });
});
