import { createFileRoute } from '@tanstack/react-router';
import { MessagesWorkspace } from '@/components/app/messages-workspace';
import { messagesSearch } from '@/lib/messages-data';
export const Route = createFileRoute('/messages')({
  validateSearch: messagesSearch,
  head: () => ({
    meta: [
      { title: 'Mensagens · CommonRoom' },
      {
        name: 'description',
        content:
          'Converse com seus amigos sobre suas próximas histórias no CommonRoom.',
      },
      { property: 'og:title', content: 'Mensagens · CommonRoom' },
      {
        property: 'og:description',
        content: 'Conversas diretas com seus companheiros de leitura.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: MessagesWorkspace,
});
