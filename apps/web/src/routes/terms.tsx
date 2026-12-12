import { createFileRoute } from '@tanstack/react-router';
import { LegalPage, type LegalSection } from '@/components/ui/legal-page';

export const Route = createFileRoute('/terms')({
  head: () => ({
    meta: [
      { title: 'Termos de Uso · CommonRoom' },
      {
        name: 'description',
        content: 'As regras para usar o CommonRoom e participar dos clubes.',
      },
      { property: 'og:title', content: 'Termos de Uso · CommonRoom' },
      {
        property: 'og:description',
        content: 'As regras para usar o CommonRoom e participar dos clubes.',
      },
    ],
  }),
  component: TermsPage,
});

const sections: LegalSection[] = [
  {
    title: 'Conta e acesso',
    body: (
      <p>
        O cadastro é realizado com e-mail e senha, de uso pessoal e
        intransferível. Você é responsável pela segurança das suas credenciais e
        por todas as atividades realizadas na sua conta.
      </p>
    ),
  },
  {
    title: 'Clubes e papéis',
    body: (
      <p>
        Os clubes podem ser públicos, privados ou por convite. Proprietários e
        moderadores são responsáveis por gerir membros, aprovar solicitações de
        entrada, abrir e encerrar ciclos, conduzir enquetes (polls) e moderar o
        conteúdo da comunidade.
      </p>
    ),
  },
  {
    title: 'Regras de spoiler',
    body: (
      <p>
        O CommonRoom protege o ritmo de cada participante. Discussões em ciclos
        devem ser vinculadas ao checkpoint correspondente, e o autor só pode
        marcar o limite de spoiler até o próprio progresso registrado no ciclo.
        O chat geral de cada clube é estritamente livre de spoilers.
      </p>
    ),
  },
  {
    title: 'Conteúdo do usuário',
    body: (
      <p>
        Você mantém a autoria sobre seus posts, comentários e reviews e se
        compromete a não publicar conteúdo ofensivo, ilegal, discurso de ódio ou
        spam. Qualquer membro pode denunciar conteúdos que violem estas regras.
      </p>
    ),
  },
  {
    title: 'Moderação e revisão',
    body: (
      <p>
        Conteúdos sinalizados pela moderação automática ficam ocultos para os
        demais usuários, mas continuam visíveis para o autor, junto com o motivo
        da ação. O autor pode solicitar uma única revisão humana por conteúdo,
        avaliada pelo proprietário ou por um moderador do clube.
      </p>
    ),
  },
  {
    title: 'Saída e encerramento',
    body: (
      <p>
        Ao sair de um clube, o membro perde acesso imediato às salas e
        discussões internas, mas suas contribuições anteriores permanecem no
        histórico do clube. Se você quiser excluir sua conta e for o único
        proprietário de algum clube ativo, precisará transferir a posse ou
        excluir o clube antes.
      </p>
    ),
  },
];

function TermsPage() {
  return (
    <LegalPage
      title="Termos de Uso"
      updated="Última atualização: 07 de dezembro de 2026 · Versão 1.0"
      sections={sections}
      seeAlso={{ to: '/privacy', label: 'Política de Privacidade' }}
    />
  );
}
