import { createFileRoute } from '@tanstack/react-router';
import { MessagesChat } from '@/components/app/messages-chat';
export const Route = createFileRoute('/messages/')({
  head: () => ({
    meta: [
      { title: 'Mensagens · CommonRoom' },
      {
        name: 'description',
        content:
          'Suas conversas com amigos no CommonRoom, em uma demonstração interativa.',
      },
      { property: 'og:title', content: 'Mensagens · CommonRoom' },
      {
        property: 'og:description',
        content:
          'Abra uma conversa e compartilhe suas impressões sem spoilers.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: MessagesIndex,
});
function MessagesIndex() {
  return <MessagesChat key="ana" id="ana" desktopDefault />;
}
