import {
  createFileRoute,
  Link,
  notFound,
  useRouter,
  type ErrorComponentProps,
} from '@tanstack/react-router';
import { MessagesChat } from '@/components/app/messages-chat';
import { Button } from '@/components/ui/button';
import { getChatPerson } from '@/lib/messages-data';
export const Route = createFileRoute('/messages/$id')({
  loader: ({ params }) => {
    const person = getChatPerson(params.id);
    if (!person) throw notFound();
    return person;
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? `Conversa com ${loaderData.name} · CommonRoom`
          : 'Mensagens · CommonRoom',
      },
      {
        name: 'description',
        content: 'Conversa direta demonstrativa com um amigo do CommonRoom.',
      },
      { property: 'og:title', content: 'Conversa · CommonRoom' },
      {
        property: 'og:description',
        content: 'Troque impressões com seus amigos.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      ...(!loaderData ? [{ name: 'robots', content: 'noindex' }] : []),
    ],
  }),
  component: ConversationPage,
  notFoundComponent: () => (
    <div className="p-6">
      <h2 className="font-serif text-xl">Conversa não encontrada</h2>
      <Link to="/messages" className="mt-4 inline-block underline">
        Voltar para Mensagens
      </Link>
    </div>
  ),
  errorComponent: ConversationError,
});
function ConversationPage() {
  const { id } = Route.useParams();
  return <MessagesChat key={id} id={id} />;
}
function ConversationError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="p-6">
      <p>Não foi possível abrir esta conversa.</p>
      <Button
        className="mt-4"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Tentar novamente
      </Button>
    </div>
  );
}
