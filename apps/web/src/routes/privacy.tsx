import { createFileRoute } from '@tanstack/react-router';
import { LegalPage, type LegalSection } from '@/components/ui/legal-page';

export const Route = createFileRoute('/privacy')({
  head: () => ({
    meta: [
      { title: 'Política de Privacidade · CommonRoom' },
      {
        name: 'description',
        content: 'Como o CommonRoom coleta, usa e protege seus dados.',
      },
      { property: 'og:title', content: 'Política de Privacidade · CommonRoom' },
      {
        property: 'og:description',
        content: 'Como o CommonRoom coleta, usa e protege seus dados.',
      },
    ],
  }),
  component: PrivacyPage,
});

const sections: LegalSection[] = [
  {
    title: 'Dados que coletamos',
    body: (
      <>
        <p>
          Coletamos apenas os dados necessários para o funcionamento da
          plataforma. Isso inclui informações de conta (e-mail, nome de usuário
          e senha, que é armazenada com hash seguro e nunca em texto puro) e
          dados de perfil, como avatar, bio e gêneros favoritos.
        </p>
        <p>
          Também guardamos suas conexões de amizade, seu progresso nos ciclos de
          leitura e exibição, as avaliações (reviews) que você publica, os
          clubes dos quais participa e as mensagens que troca na plataforma.
        </p>
        <p>
          Para manter sua sessão, o CommonRoom usa apenas cookies estritamente
          necessários e protegidos (<code>httpOnly</code>): um token de acesso
          de curta duração (15 minutos) e um token de renovação (7 dias). Eles
          não são usados para rastreamento nem publicidade e são apagados quando
          você sai da conta.
        </p>
        <p>
          Não usamos ferramentas de analytics de terceiros. As fontes do site
          são carregadas do Google Fonts, que recebe o endereço do seu navegador
          ao entregar os arquivos.
        </p>
      </>
    ),
  },
  {
    title: 'Como usamos',
    body: (
      <p>
        Usamos esses dados para operar os clubes, sincronizar seu progresso e
        aplicar a proteção contra spoilers de acordo com o ponto em que você
        está em cada obra. Eles também servem para enviar notificações
        relevantes e gerar recomendações personalizadas de obras e clubes a
        partir das suas avaliações, obras concluídas, abandonos e itens salvos.
      </p>
    ),
  },
  {
    title: 'Mensagens privadas',
    body: (
      <p>
        Mensagens diretas (DMs) são privadas entre os participantes da conversa.
        Elas não são utilizadas para alimentar algoritmos de recomendação sem a
        sua autorização explícita.
      </p>
    ),
  },
  {
    title: 'Moderação automática',
    body: (
      <p>
        Conteúdos públicos — posts, comentários, reviews e mensagens em salas de
        clubes — passam por verificação automática de moderação para manter um
        ambiente seguro. Eles podem receber avisos ou ser ocultados conforme as
        regras da comunidade, e você sempre pode solicitar uma revisão humana.
      </p>
    ),
  },
  {
    title: 'Visibilidade e controles',
    body: (
      <p>
        Você controla o que aparece no seu perfil público e quem pode visualizar
        suas atividades e listas. Esses ajustes ficam na página de Configurações
        (<code>/settings</code>).
      </p>
    ),
  },
  {
    title: 'Exclusão de conta',
    body: (
      <>
        <p>
          Ao excluir sua conta, aplicamos uma política de anonimização (
          <em>soft delete</em>): todos os dados pessoais identificáveis —
          e-mail, senha, bio, avatar e lista de amigos — são apagados
          imediatamente.
        </p>
        <p>
          Para não quebrar discussões existentes nos clubes, posts, comentários
          e reviews antigos permanecem visíveis de forma anônima, sob o rótulo{' '}
          <strong>“Usuário excluído”</strong>.
        </p>
      </>
    ),
  },
];

function PrivacyPage() {
  return (
    <LegalPage
      title="Política de Privacidade"
      updated="Última atualização: 12 de dezembro de 2026 · Versão 1.1"
      sections={sections}
      seeAlso={{ to: '/terms', label: 'Termos de Uso' }}
    />
  );
}
